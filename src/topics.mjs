// The summaries describe individual studies. The questions are editorial,
// not a task list, readiness score, or timeline from The Kidney Project.
export const topics = {
  routes: {
    part:'Blood path', view:'implant', action:'Trace blood in 3D', cue:'How do the channels affect clotting?',
    question:'Can blood keep flowing without clots?',
    evidence:'A computer model compared two routes through a filter. Tiny blood particles called platelets spent less time inside when the flow split across several channels.',
    unknown:'A shorter trip alone can’t tell us whether clots would form in a working implant.',
    next:'Show what happens to blood over longer periods in a working device, including whether any channels become blocked.',
    read:'Compare the two routes', kind:'Computer simulation', title:'Platelet travel time', source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5809289/',
    prompt:'If a platelet gets through faster, does that tell us whether a clot will form?',
    share:'How might the shape of a channel affect blood flow? Compare two routes in a simulation and see why speed alone can’t tell us whether blood will clot.',
    file:'tracers.mjs',task:'Check that blood cells stay in the blood channel when you switch between the lab’s presets.',
  },
  membrane: {
    part:'Silicon filter', view:'filter', action:'See the filter in 3D', cue:'What if the filter leaks?',
    question:'Can the filter keep useful proteins in the blood?',
    evidence:'In an early study in dogs, researchers found tiny cracks in some filters. More albumin, a protein the body needs, crossed those membranes.',
    unknown:'How long can a full-size filter let water and waste through while keeping enough protein in the blood?',
    next:'Track both protein leakage and fluid flow in the same filters over longer periods. A filter could hold on to protein simply because it has clogged.',
    read:'Look at the filter study', kind:'Early animal study', title:'Filter durability', source:'https://pubmed.ncbi.nlm.nih.gov/26978710/',
    prompt:'Why might a filter that lets more fluid through also lose something the body needs?',
    share:'What should a kidney filter keep? A tiny opening can help remove waste, but the body also needs to hold on to proteins like albumin.',
    file:'device.mjs',task:'Compare the model’s filter label with the paper. Could a reader tell that large proteins are meant to stay in the blood?',
  },
  survival: {
    part:'Living cells', view:'cells', action:'See the cells in 3D', cue:'How long can these cells work?',
    question:'Can the cells keep doing their job?',
    evidence:'In a seven-day test in pigs, about 90% of the kidney cells the team counted were alive.',
    unknown:'Counting live cells can’t tell us how much water and salt they can return to blood over time.',
    next:'Measure how much water and salt the cells return as conditions change, and how long they can keep doing it.',
    read:'See how cells were counted', kind:'Animal study', title:'Cell survival', source:'https://www.nature.com/articles/s41467-023-39888-2#Fig6',
    prompt:'If 90% of the cells are alive, does that tell us how much water they returned?',
    share:'Being alive and doing a job are different things. See how researchers counted living kidney cells in an animal study and what they still need to measure.',
    file:'studies.mjs',task:'Check the labels against Figure 6. Can a reader tell that each bar measures living cells, and that the two groups were separate?',
  },
  prototype: {
    part:'Whole device', view:'implant', action:'Open the implant in 3D', cue:'Could the two parts work together?',
    question:'Could a full-size implant work for years?',
    evidence:'A small prototype combined a filter with living cells in a pig for 72 hours. The team reported that the cells returned over 90% of the filtered fluid to the blood.',
    unknown:'That tells us about fluid in a short test. We still need to learn how well a larger device could remove waste and work safely over time.',
    next:'Test the complete system at a useful scale, check for lasting function and complications, then establish safety and benefit in people.',
    read:'Follow the filtered fluid', kind:'Prototype in an animal', title:'Combined prototype', source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC13134794/#F2',
    prompt:'What else would we need to know before a three-day result could tell us about years of use?',
    share:'A small filter and living cells have worked together in a short animal experiment. What would it take for a larger implant to work safely for years?',
    file:'model.mjs',task:'Change the water return setting. Does the model make it clear which volume goes back to blood and which drains to the bladder?',
  },
}
export const site = 'https://mettavector.github.io/implantable-kidney/'
export const repo = 'https://github.com/mettavector/implantable-kidney'
export const ucsf = 'https://pharm.ucsf.edu/kidney'
