
export const calculateDuration = (
  date: string, 
  inTime: string, 
  outTime: string | null, 
  lunchHours: number = 0, 
  lunchMinutes: number = 0
): number => {
  if (!outTime || !inTime) return 0;
  
  const start = new Date(`${date}T${inTime}`);
  const end = new Date(`${date}T${outTime}`);
  
  let diffInMs = end.getTime() - start.getTime();
  
  if (diffInMs < 0) {
    diffInMs += 24 * 60 * 60 * 1000;
  }
  
  const totalWorkMs = diffInMs;
  const lunchMs = (lunchHours * 60 * 60 * 1000) + (lunchMinutes * 60 * 1000);
  
  const finalMs = Math.max(0, totalWorkMs - lunchMs);
  const hours = finalMs / (1000 * 60 * 60);
  
  return parseFloat(hours.toFixed(2));
};

export const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

export const formatDateDisplay = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
};
