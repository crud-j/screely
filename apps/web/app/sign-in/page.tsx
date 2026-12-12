import SignInForm from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        Sign in to Screely
      </h1>
      <SignInForm />
    </main>
  );
}
