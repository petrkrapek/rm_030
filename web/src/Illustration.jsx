import React from 'react'
export default function Illustration() {
  return (
    <svg className="art" viewBox="0 0 240 180" aria-hidden="true">
      <defs>
        <linearGradient id="body" x1="0" x2=".7" y1="0" y2="1">
          <stop stopColor="#92c8ff" />
          <stop offset="1" stopColor="#3576e4" />
        </linearGradient>
        <linearGradient id="belly" x2="0.5" y2="1">
          <stop stopColor="#d3edff" />
          <stop offset="1" stopColor="#7db2fb" />
        </linearGradient>
        <path id="leaf" d="M0 0 Q-13 -21 -3 -46 Q12 -29 0 0" />
      </defs>
      <circle fill="#f1f7ff" cx="117" cy="94" r="77" />
      <g fill="#e1efff">
        <circle cx="23" cy="52" r="4" />
        <circle cx="192" cy="30" r="3" />
        <circle cx="217" cy="65" r="5" />
        <path d="M0 78Q29 68 56 122Q46 79 73 79Q110 58 136 101Q171 83 180 106Q222 65 240 95V163H0Z" />
      </g>
      <g fill="#c6dfff">
        <use
          href="#leaf"
          transform="translate(40 115) rotate(-44) scale(1.35)"
        />
        <use
          href="#leaf"
          transform="translate(49 112) rotate(-15) scale(1.85)"
        />
        <use href="#leaf" transform="translate(49 103) rotate(31)" />
        <use
          href="#leaf"
          transform="translate(198 131) rotate(39) scale(1.5)"
        />
        <use href="#leaf" transform="translate(193 132) rotate(8)" />
      </g>
      <path d="M-5 129Q116 92 250 129L250 138Q126 109 -5 144Z" fill="#709fdf" />
      <path
        d="M8 134Q55 123 102 119"
        fill="none"
        stroke="#578ace"
        strokeWidth="2"
      />
      <path
        d="M96 80C66 75 28 93 47 128C64 160 110 137 94 111C84 94 60 105 68 120Q73 129 82 121"
        fill="none"
        stroke="#3879de"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M79 122C77 119 83 119 82 115C81 111 75 112 74 116C73 124 86 128 89 119C96 96 54 94 56 119C58 148 105 143 100 115"
        fill="none"
        stroke="#e5f1ff"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path
        d="M111 83L135 96L146 109L143 115L132 108L115 104L99 97Z"
        fill="#265fc8"
      />
      <path
        d="M56 85Q80 49 116 51L149 60Q148 102 117 103Q85 104 73 92Z"
        fill="url(#body)"
      />
      <path
        d="M77 91Q106 95 138 79L147 86Q131 111 100 102Z"
        fill="url(#belly)"
      />
      <path
        d="M72 71Q82 59 91 58L84 77ZM95 56L111 54L104 74ZM115 54L128 56L120 70Z"
        fill="#2463cb"
        opacity=".48"
      />
      <path
        d="M89 82Q101 72 109 88L103 109L115 113Q118 118 112 118L94 117Q88 116 90 108L95 98Q79 97 89 82Z"
        fill="#3774db"
      />
      <path
        d="M92 88Q94 82 101 85"
        fill="none"
        stroke="#6fa9fa"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M123 71Q123 46 136 36Q148 31 162 47Q185 51 195 71Q199 78 189 85Q174 96 141 93Z"
        fill="url(#body)"
      />
      <path d="M143 79Q169 86 196 76Q191 94 151 94Z" fill="#bedfff" />
      <path
        d="M153 80Q173 86 194 76"
        fill="none"
        stroke="#2059ae"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="160" cy="62" r="17" fill="#4376dc" />
      <circle cx="160" cy="62" r="13" fill="white" />
      <circle cx="164" cy="62" r="8" fill="#123672" />
      <circle cx="167" cy="59" r="3" fill="white" />
      <circle cx="186" cy="70" r="1.8" fill="#123672" />
      <path
        d="M139 82Q151 81 156 99L169 111Q174 118 166 118L155 117L136 99Q129 85 139 82Z"
        fill="#4284eb"
      />
      <g fill="#b5deff">
        <circle cx="131" cy="70" r="3" />
        <circle cx="120" cy="79" r="2" />
        <circle cx="112" cy="74" r="2" />
        <circle cx="76" cy="83" r="2.5" />
        <circle cx="136" cy="56" r="2.5" />
      </g>
      <g fill="#96c1ff">
        <use href="#leaf" transform="translate(19 137) rotate(-42)" />
        <use
          href="#leaf"
          transform="translate(217 144) rotate(40) scale(1.4)"
        />
        <use href="#leaf" transform="translate(217 144) rotate(-23)" />
      </g>
      <path
        d="M0 133Q21 129 39 150Q63 145 77 163Q96 146 117 159Q145 132 165 149Q186 117 214 139L240 114V180H0"
        fill="#d7e9ff"
      />
      <path
        d="M0 156Q47 141 81 171Q126 155 150 163Q188 146 240 151V180H0"
        fill="#ebf4ff"
      />
      <path
        d="M0 167Q21 159 56 173Q126 167 141 177Q181 158 240 167V181H0"
        fill="white"
      />
    </svg>
  )
}
