import React from 'react'

// Chameleon sedí na větvi průběhu. Barvu kůže určuje proměnná --skin,
// kterou nastavuje třída stavu (viz .branch v style.css).
export default function Mascot() {
  return (
    <svg className="mascot" viewBox="0 0 200 100" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path
          className="m-body-line"
          d="M100 66C82 78 58 86 40 77C20 66 22 36 44 32C62 29 72 46 62 57C54 65 43 59 45 50"
          strokeWidth="12"
        />
        <path
          className="m-light-line"
          d="M84 77C66 85 50 86 38 79"
          strokeWidth="3"
        />
      </g>
      <path
        className="m-dark"
        d="M88 62Q80 74 84 88L78 95Q76 99 81 99H97Q101 99 99 95L94 91Q96 80 106 72Z"
      />
      <path
        className="m-dark"
        d="M138 66Q136 80 142 88L137 95Q135 99 140 99H155Q159 99 157 95L152 90Q152 78 156 68Z"
      />
      <path
        className="m-body"
        d="M80 60Q84 22 124 18Q138 6 152 10Q160 20 172 28Q190 34 194 46Q194 54 184 58Q168 66 154 64Q134 82 104 78Q84 76 80 60Z"
      />
      <path
        className="m-light"
        d="M86 70Q116 78 150 63Q134 82 104 78Q92 77 86 70Z"
      />
      <path
        className="m-dark band"
        d="M96 36L104 27L108 62L100 66ZM114 21L124 18L126 58L117 62Z"
      />
      <path
        className="m-dark-line"
        d="M160 54Q178 56 192 47"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle className="m-dark" cx="162" cy="36" r="13" />
      <circle className="m-light" cx="163" cy="36" r="9" />
      <circle className="m-eye" cx="166" cy="37" r="4.6" />
      <circle fill="#fff" cx="167.6" cy="35.4" r="1.5" />
    </svg>
  )
}
