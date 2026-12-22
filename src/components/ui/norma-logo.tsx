import type { SVGProps } from "react";

interface NormaLogoProps extends SVGProps<SVGSVGElement> {
  /** Accessible label for screen readers */
  label?: string;
}

/**
 * Logotipo vetorial oficial da Norma (importado de /svg/logo norma.svg).
 * Utiliza `fill="currentColor"` para se adaptar perfeitamente a fundos escuros e claros.
 */
export function NormaLogo({
  className = "h-6 w-auto",
  label = "Norma — Sistemas de Marca",
  ...props
}: NormaLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 469.65 98.61"
      fill="currentColor"
      role="img"
      aria-label={label}
      className={className}
      {...props}
    >
      <path d="M33.62,1.69l12.52,53.03V1.69h33.62v95.23h-33.62l-12.52-53.03v53.03H0V1.69H33.62Z" />
      <path d="M172.17,49.23c0,33.2-17.16,49.38-42.76,49.38s-42.63-16.18-42.63-49.38S103.94,0,129.41,0,172.17,16.18,172.17,49.23ZM121.81,49.23c0,15.34,1.69,21.39,7.6,21.39s7.73-6.05,7.73-21.39-1.83-21.24-7.73-21.24S121.81,33.9,121.81,49.23Z" />
      <path d="M220.97,1.69c25.46,0,42.62,9.42,42.62,28.97,0,15.2-10.41,22.79-27.01,25.33,15.48,3.51,25.89,11.95,25.89,30.38v10.55h-35.03v-14.07c0-14.49-5.77-18.14-14.49-18.56v32.63h-33.76V1.69H220.97ZM212.95,41.36h7.04c6.61,0,8.58-2.25,8.58-5.77s-1.97-5.91-8.58-5.91h-7.04V41.36Z" />
      <path d="M313.66,1.69l7.03,61.47,7.6-61.47h40.79v95.23h-33.62v-63.16l-9.14,63.16h-12.66l-9.42-61.61v61.61h-33.62V1.69H313.66Z" />
      <path d="M443.49,0l26.16,96.92h-33.9l-2.25-11.82h-22.65l-2.25,11.82h-32.49L402.27,0H443.49ZM416.48,57.11h11.81l-5.76-30.38L416.48,57.11Z" />
    </svg>
  );
}
