import { PRODUCT_BRAND } from "../../config/brand";

export default function BrandMark({ className = "" }) {
  return <img className={`skillaxis-brand-mark ${className}`} src={PRODUCT_BRAND.icon} alt={`${PRODUCT_BRAND.name} icon`} width="32" height="32" decoding="async" />;
}
