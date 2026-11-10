// Сума з запиту — гривні з копійками (450.5), у сервісах — цілі копійки.
export function toKop(amount: number): number {
  return Math.round(amount * 100);
}
