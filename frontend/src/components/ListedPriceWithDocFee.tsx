function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

type ListedPriceWithDocFeeProps = {
  price: number;
  documentationFee: number;
  /** Card grid vs vehicle detail headline. */
  variant?: "card" | "detail";
};

export default function ListedPriceWithDocFee({
  price,
  documentationFee,
  variant = "card",
}: ListedPriceWithDocFeeProps) {
  const priceClass =
    variant === "detail"
      ? "text-2xl font-semibold text-foreground"
      : "font-semibold text-foreground";
  const feeClass =
    variant === "detail" ? "text-sm text-muted mt-0.5" : "text-xs text-muted mt-0.5";

  return (
    <div>
      <span className={priceClass}>{formatPrice(price)}</span>
      <p className={feeClass}>+ {formatPrice(documentationFee)} documentation fee</p>
    </div>
  );
}
