const indiaHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" });

export function isStudyPreparationTime(date = new Date()) {
  const hour = Number(indiaHour.format(date));
  return hour >= 8 && hour < 21;
}
