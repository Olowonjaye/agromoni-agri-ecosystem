import { SignUpForm } from "../components/AuthForms";
import { Brand } from "../components/Shell";

// Standalone signup route kept thin: it reuses the shared SignUpForm so there
// is a single source of truth for the sign-up experience and design system.
export function SignupPage() {
  return (
    <div className="min-h-screen bg-canvas px-5 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <SignUpForm />
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
