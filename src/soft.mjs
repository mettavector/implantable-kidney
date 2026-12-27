// Offline fallback for browsers without WebGL2. Draw the same geometry and camera,
// caching all fixed surfaces between camera moves. Particles remain live.
import * as T from 'three'
export function softwareView(canvas) {
  const ctx = canvas.getContext('2d'),
    buffer = document.createElement('canvas'),
    page = buffer.getContext('2d')
  if (!ctx || !page) throw new Error('Canvas graphics unavailable')
  let w = 0,
    h = 0,
    depth,
    pixels,
    stamp = '',
    view = new T.Matrix4(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3()
  let verts = new Float32Array(0),
    frustum = new T.Frustum(),
    inst = new T.Matrix4(),
    obj = new T.Matrix4()
  function setSize(W, H) {
    const scale = Math.min(1.6, Math.sqrt(680000 / (W * H)))
    canvas.width = buffer.width = w = Math.round(W * scale)
    canvas.height = buffer.height = h = Math.round(H * scale)
    depth = new Float32Array(w * h)
    pixels = page.createImageData(w, h)
    stamp = ''
  }
  function drawMesh(mesh) {
    if (!frustum.intersectsObject(mesh)) return
    const mat = mesh.material,
      geo = mesh.geometry,
      pa = geo.attributes.position,
      na = geo.attributes.normal
    if (!(pa && na && mat.color)) return
    const point = pa.array,
      nn = na.array,
      m = matrix.multiplyMatrices(view, mesh.matrixWorld).elements
    const rot = normal.getNormalMatrix(mesh.matrixWorld).elements
    if (verts.length < pa.count * 4) verts = new Float32Array(pa.count * 4)
    const v = verts
    for (let j = 0, i = 0; j < point.length; j += 3, i += 4) {
      const x = point[j],
        y = point[j + 1],
        z = point[j + 2],
        f = m[3] * x + m[7] * y + m[11] * z + m[15]
      if (f < .038) {
        v[i + 2] = 2
        continue
      }
      v[i] = .5 * w * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / f)
      v[i + 1] = .5 * h * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / f)
      v[i + 2] = (m[2] * x + m[6] * y + m[10] * z + m[14]) / f
      const a = nn[j],
        b = nn[j + 1],
        c = nn[j + 2]
      const u = rot[0] * a + rot[3] * b + rot[6] * c,
        r = rot[1] * a + rot[4] * b + rot[7] * c,
        s = rot[2] * a + rot[5] * b + rot[8] * c
      const mag = 1 / (Math.sqrt(u * u + r * r + s * s) || 1)
      const key = Math.max(0, (-u * .44 + r * .57 + s * .69) * mag),
        rim = Math.max(0, (.77 * u + .13 * r - .61 * s) * mag)
      v[i + 3] = mat.isMeshBasicMaterial
        ? 1
        : .56 + .55 * key + .35 * rim + .08 * Math.max(0, .6 * s - r * .78) * mag
    }
    const rgb = mat.color.clone().convertLinearToSRGB(),
      hasAlpha = mat.transparent && mat.depthTest
    // Darker transparent tubing leaves the moving cells visible on top.
    const opacity = hasAlpha ? .70 : 1
    const red = (rgb.r * opacity + .105 * (1 - opacity)) * 255,
      green = (rgb.g * opacity + .21 * (1 - opacity)) * 255,
      blue = (rgb.b * opacity + .24 * (1 - opacity)) * 255
    const list = geo.index?.array,
      limit = list ? list.length : pa.count,
      raw = pixels.data,
      always = !mat.depthTest
    for (let j = 0; j < limit; j += 3) {
      const a = 4 * (list ? list[j] : j),
        b = 4 * (list ? list[j + 1] : j + 1),
        c = 4 * (list ? list[j + 2] : j + 2)
      const z = v[a + 2],
        zz = v[b + 2],
        zzz = v[c + 2]
      if (z > 1 || zz > 1 || zzz > 1) continue
      const x = v[a],
        y = v[a + 1],
        xb = v[b],
        yb = v[b + 1],
        xc = v[c],
        yc = v[c + 1]
      const x0 = Math.max(0, Math.ceil(Math.min(x, xb, xc) - .5)),
        x1 = Math.min(w - 1, Math.floor(Math.max(x, xb, xc) - .5))
      if (x0 > x1) continue
      const y0 = Math.max(0, Math.ceil(Math.min(y, yb, yc) - .5)),
        y1 = Math.min(h - 1, Math.floor(Math.max(y, yb, yc) - .5))
      if (y0 > y1) continue
      const m1 = yb - yc,
        m2 = xc - xb,
        n1 = yc - y,
        n2 = x - xc,
        d = m1 * n2 + m2 * (y - yc)
      if (Math.abs(d) < .00001) continue
      const l1 = m1 / d,
        l2 = m2 / d,
        l3 = n1 / d,
        l4 = n2 / d
      for (let py = y0; py <= y1; py++) {
        const f1 = (py + .5 - yc) * l2,
          f2 = (py + .5 - yc) * l4
        let index = py * w + x0
        for (let px = x0; px <= x1; px++, index++) {
          const dx = px + .5 - xc,
            t = dx * l1 + f1,
            u = dx * l3 + f2,
            s = 1 - t - u
          if (t < -.000001 || u < -.000001 || s < -.000001) continue
          const pz = t * z + u * zz + s * zzz
          if (!always && depth[index] <= pz) continue
          depth[index] = pz
          const light = t * v[a + 3] + u * v[b + 3] + s * v[c + 3],
            k = index * 4
          raw[k] = red * light
          raw[k + 1] = green * light
          raw[k + 2] = blue * light
          raw[k + 3] = 255
        }
      }
    }
  }
  function particles(mesh, camera) {
    const geo = mesh.geometry,
      mat = mesh.material,
      tint = mat.color.getStyle()
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    ctx.fillStyle = tint
    ctx.strokeStyle = tint
    ctx.globalAlpha = mat.opacity
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, inst)
      obj.multiplyMatrices(mesh.matrixWorld, inst)
      const m = matrix.multiplyMatrices(view, obj).elements
      if (m[15] < .038) continue
      const x = (1 + m[12] / m[15]) * w * .5,
        y = (1 - m[13] / m[15]) * h * .5
      if (x < 0 || x >= w || y < 0 || y >= h) continue
      const r = Math.max(
        .65,
        (geo.boundingSphere.radius *
          obj.getMaxScaleOnAxis() *
          camera.projectionMatrix.elements[5] *
          h *
          .5) /
          m[15],
      )
      const z = m[14] / m[15],
        near = depth[Math.floor(y) * w + Math.floor(x)]
      const size = (r * 2) / (h * camera.projectionMatrix.elements[5])
      if (mat.depthTest && z > near + (.085 / m[15]) * size * 3.7) continue
      ctx.beginPath()
      if (mesh.userData.tracer) {
        ctx.moveTo(x - r, y)
        ctx.lineTo(x, y - r)
        ctx.lineTo(x + r, y)
        ctx.lineTo(x, y + r)
        ctx.closePath()
        ctx.fill()
      } else if (geo.type === 'TorusGeometry') {
        ctx.lineWidth = Math.max(1.25, r * .15)
        ctx.ellipse(x, y, r * .17, r * .94, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        const blood = mat.color.r > .85 && mat.color.g < .6
        ctx.ellipse(x, y, r, blood ? r * .57 : r, blood ? .62 : 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  function render(scene, camera) {
    if (!w || !h) return
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const still = [],
      dots = []
    scene.traverseVisible((m) => {
      if (m.isInstancedMesh) dots.push(m)
      else if (m.isMesh) still.push(m)
    })
    const tag = view.elements.join() + '|' + still.map((o) => o.id).join()
    if (tag !== stamp) {
      frustum.setFromProjectionMatrix(view)
      depth.fill(Infinity)
      pixels.data.fill(0)
      still.sort((a, b) => a.renderOrder - b.renderOrder).forEach(drawMesh)
      page.putImageData(pixels, 0, 0)
      stamp = tag
    }
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(buffer, 0, 0)
    dots.sort((a, b) => a.renderOrder - b.renderOrder).forEach((o) => particles(o, camera))
    ctx.globalAlpha = 1
  }
  return { software: true, setSize, render, setPixelRatio() {}, setClearColor() {} }
}
