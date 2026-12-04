import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function RegistroPage() {
  return (
    <Suspense fallback={null}>
      <SignUp />
    </Suspense>
  );
}