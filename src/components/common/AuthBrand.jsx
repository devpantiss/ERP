import BrandMark from "./BrandMark";

export function AuthBrandIcon({ className = "" }) {
  return <span className={`brand-icon ${className}`}><BrandMark /></span>;
}
