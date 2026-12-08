export const SEM_ORDER = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export function isRealGpa(val) {
  const s = val == null ? "" : String(val).trim();
  return Boolean(s && s !== "-" && s !== "0" && s !== "0.0" && s !== "0.00" && Number(s) > 0);
}

export function parseSemesterJSON(data, targetSem) {
  if (!data || data.IsSuccessfull !== true || !Array.isArray(data.InternalMarksList) || data.InternalMarksList.length === 0) {
    return { authFailed: false, portalError: false, released: false, rawStatus: "Record not found yet" };
  }

  const item = data.InternalMarksList[0];
  const gpaRaw = item[`GPASemester${targetSem}`];
  const creditsRaw = item[`CreditsSemester${targetSem}`];

  const gpa = gpaRaw == null ? "" : String(gpaRaw).trim();
  const credits = creditsRaw == null ? "" : String(creditsRaw).trim();

  if (!isRealGpa(gpa)) {
    let lastIdx = -1;
    for (let i = 0; i < SEM_ORDER.length; i++) {
      if (isRealGpa(item[`GPASemester${SEM_ORDER[i]}`])) lastIdx = i;
    }
    const targetIdx = SEM_ORDER.indexOf(targetSem);
    const cgpaNote = isRealGpa(item.CGPA) ? ` · CGPA: ${String(item.CGPA).trim()}` : "";
    if (lastIdx >= 0 && targetIdx > lastIdx + 1) {
      const expectedSem = SEM_ORDER[lastIdx + 1];
      return {
        authFailed: false,
        portalError: false,
        released: false,
        rawStatus: `Sem ${targetSem} not out — latest on SLCM is Sem ${SEM_ORDER[lastIdx]}${cgpaNote} (next expected is Sem ${expectedSem}). Wrong semester?`
      };
    }
    if (lastIdx === -1 && targetIdx > 0) {
      return {
        authFailed: false,
        portalError: false,
        released: false,
        rawStatus: `Sem ${targetSem} not out (no past semester GPAs found on SLCM yet)`
      };
    }
    const latestNote = lastIdx >= 0 ? ` (Latest: Sem ${SEM_ORDER[lastIdx]}${cgpaNote})` : "";
    return { authFailed: false, portalError: false, released: false, rawStatus: `Sem ${targetSem}: ${gpa || "-"}${latestNote}` };
  }

  const cgpa = item.CGPA == null ? "-" : String(item.CGPA).trim();
  const totalCredits = item.TotalCredits == null ? "-" : String(item.TotalCredits).trim();
  const gpaData = {
    sem: targetSem,
    gpa,
    credits: credits || "-",
    cgpa,
    totalCredits
  };
  const gpaText = `Sem ${targetSem} GPA: ${gpa} (Credits: ${credits || "-"}) | CGPA: ${cgpa} (Total Credits: ${totalCredits})`;

  return { authFailed: false, portalError: false, released: true, gpaText, gpaData };
}
