import { googleEnabled } from "@/lib/auth";
import { MasukForm } from "./form";

export default function Page() {
  return <MasukForm googleEnabled={googleEnabled} />;
}
