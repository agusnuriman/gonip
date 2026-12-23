import { googleEnabled } from "@/lib/auth";
import { DaftarForm } from "./form";

export default function Page() {
  return <DaftarForm googleEnabled={googleEnabled} />;
}
