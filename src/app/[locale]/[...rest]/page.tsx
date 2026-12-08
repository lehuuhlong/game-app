import { notFound } from "next/navigation";

/** Unknown paths under a locale show that locale's not-found page (inside its layout). */
export default function CatchAll() {
  notFound();
}
