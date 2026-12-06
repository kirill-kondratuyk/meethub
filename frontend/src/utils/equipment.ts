export const equipmentToString = (equipment: string[]): string => {
  return equipment.join(', ');
};

export const equipmentFromString = (value: string): string[] => {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
};
