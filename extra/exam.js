/* Extra: everything that makes these the Amateur Extra drills. The shared app code reads it as EXAM_CONFIG. */
window.EXAM_CONFIG=(()=>{
/* The ten pool figures are the NCVEC's own drawings, in figures.js (written by tools/figure-svg.js), loaded before
   this file. Without it (a tool that reads only this file) there are none. */
const FIGS=window.EXAM_FIGS||{};
return {
  id:"extra",ns:"hamextra:",demoNs:null,cachePrefix:"hamdrills-extra-v",
  exportApp:"hamdrill-extra",exportName:"ham-extra",
  /* The other exams' drills on this site, as their own exam.js names them: a move to the new address carries their progress too. */
  others:[{id:"technician",ns:"hamdrill:",app:"hamdrill",name:"Technician"},{id:"general",ns:"hamgeneral:",app:"hamdrill-general",name:"General"}],
  shortName:"Extra",over:"Amateur Radio Service",title:"Amateur Extra Class Operator License",studyTitle:"Extra study guide",
  poolYears:"2024-2028",aboutFacts:"FCC license class Amateur Extra, exam Element 4.",
  /* Home's line on exam day. From the ARRL VEC's "What to Bring to an Exam Session", read December 2026. */
  bring:"Bring your FRN, a photo ID, the session fee and a copy of your current license. A calculator is fine with its memory cleared; a phone is not. Your exam team may ask for more.",
  /* The celebration's "What happens next", once the learner says they passed: the steps, then links as [label, address].
     The /AE identifier is 47 CFR 97.119(f)(4). */
  passed:{steps:["Keep the certificate the examiners give you, on paper or by email. It is your proof until the FCC database shows the upgrade.",
      "Already licensed? You can use your new privileges today. Add /AE after your call sign until the database catches up.",
      "An upgrade has no FCC fee."],
    links:[["FCC license search","https://wireless2.fcc.gov/UlsApp/UlsSearch/searchLicense.jsp"],["Clubs and resources","../resources.html"]]},
  examQ:50,pass:37,sections:10,idLetter:"E",mathGroups:["E5A","E5B","E5C","E5D"],
  figures:{FIGS,FIG_KEY:{}},
  demo:null
};
})();
