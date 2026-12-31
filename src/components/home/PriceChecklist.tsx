"use client";

import { useState } from "react";
import { Illustration } from "@/components/meja/Doodle";
import s from "./home.module.css";

/** Bagian ilustrasi yang menjadi jelas saat baris ke-n dicentang: orang & kado, tanaman, hati & bintang. */
const PARTS = [[s.partPerson], [s.partLeft, s.partRight], [s.partHearts]];

/** Poin harga yang bisa dicentang; tiap centang melengkapi gambar di sampingnya. */
export function PriceChecklist({ rows }: { rows: [string, string, string] }) {
  const [checked, setChecked] = useState([true, false, false]);
  return (
    <>
      <div className={s.checks}>
        {rows.map((text, i) => (
          <label key={text} className={s.check}>
            <input type="checkbox" checked={checked[i]} onChange={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      <div className={s.frame} aria-hidden="true">
        {PARTS.map((parts, row) => parts.map((part) => <Illustration key={part} name="senyum" className={`${s.drawing} ${part} ${checked[row] ? s.drawn : ""}`} />))}
      </div>
    </>
  );
}
