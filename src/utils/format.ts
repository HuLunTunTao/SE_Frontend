export const formatTimestamp = (timestamp: number): string => {
  const date = new Date(timestamp * 1000);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

export const formatPrice = (price: number): string => `¥${price.toFixed(2)}`;

export const toUnixTimestamp = (): number => Math.floor(Date.now() / 1000);

export const buildRequestId = (): string => `req_${Date.now()}`;
