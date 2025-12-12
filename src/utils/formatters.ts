// Format currency for PDF (Rs. prefix - works with all fonts)
export const formatCurrency = (amount: number): string => {
    const formatted = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
    return `Rs.${formatted}`;
};

// Format currency with ₹ symbol (for HTML/Web display)
export const formatCurrencySymbol = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
};
