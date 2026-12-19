const r0 = (n: number) => Math.round(Math.abs(n)).toLocaleString("en-PK");
export const pkr = (n: number) => (n < 0 && Math.round(Math.abs(n)) > 0 ? "-" : "") + "Rs " + r0(n);
export const pkr2 = (n: number) => (n < 0 ? "-" : "") + "Rs " + Math.abs(n).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const pct1 = (n: number) => `${(n * 100).toFixed(1)}%`;
export const signed = (n: number) => `${n < 0 ? "−" : "+"}Rs ${r0(n)}`;
export const num2 = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-PK") : n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
