"use client";
import { useState, useEffect } from "react";
import { SponsorForm } from "./form";
import type { Booking } from "./bookings";

export function Time({
  value,
  countdown = false,
}: {
  value: string;
  countdown?: boolean;
}) {
  const [text, setText] = useState(value);
  useEffect(() => {
    const date = new Date(value);
    const update = () => {
      const left = Math.ceil((+date - Date.now()) / 60000);
      setText(
        date.toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "long",
        }) +
          (countdown
            ? left <= 0
              ? " (expired)"
              : " (" + Math.floor(left / 60) + "h " + (left % 60) + "m left)"
            : ""),
      );
    };
    update();
    if (countdown) {
      const timer = setInterval(update, 15000);
      return () => clearInterval(timer);
    }
  }, [value, countdown]);
  return <time dateTime={value}>{text}</time>;
}
export function Calendar({
  id,
  bookings,
  token,
}: {
  id: string;
  bookings: Booking[];
  token: string;
}) {
  const [date, setDate] = useState("");
  const start = new Date(date);
  const valid = Number.isFinite(+start);
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + 1, 1);
  end.setUTCDate(
    Math.min(
      day,
      new Date(
        Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
      ).getUTCDate(),
    ),
  );
  const conflict = bookings.find(
    (b) =>
      ["HELD", "PROCESSING", "PAID"].includes(b.status) &&
      new Date(b.starts) < end &&
      new Date(b.ends) > start,
  );
  return (
    <SponsorForm id={id} action="reserve">
      <label>
        Start in your local time
        <input
          type="datetime-local"
          className="block w-full rounded-lg border p-2"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <input type="hidden" name="key" value={token} />
      <input
        type="hidden"
        name="starts"
        value={valid ? start.toISOString() : ""}
      />
      {valid && (
        <p>
          One calendar month, ending <Time value={end.toISOString()} />.
        </p>
      )}
      {conflict ? (
        <a className="underline" href={"#term-" + conflict.id}>
          View overlapping booking
        </a>
      ) : (
        <>
          <label>
            <input type="checkbox" name="wait" /> Join the waitlist if full
          </label>
          <p>You’ll have 24 hours to pay once a place is reserved.</p>
          <button
            disabled={!valid}
            className="w-fit rounded-lg bg-slate-950 px-4 py-2 text-white disabled:opacity-50"
          >
            Reserve dates
          </button>
        </>
      )}
    </SponsorForm>
  );
}
