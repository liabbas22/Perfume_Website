import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiLoader } from "react-icons/fi";

const SignIn = () => {
  const navigate = useNavigate();
  const emailInputRef = useRef(null);

  const [email, setEmail] = useState("");
  const [acceptMarketing, setAcceptMarketing] = useState(true);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (value) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  const handleShopButton = () => {
    /*
      Hum Shopify use nahi kar rahe.
      Is button ko apne email OTP flow ke liye use kar rahe hain.
    */

    emailInputRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      emailInputRef.current?.focus();
      return;
    }

    if (!validateEmail(cleanEmail)) {
      setError("Please enter a valid email address.");
      emailInputRef.current?.focus();
      return;
    }

    try {
      setIsLoading(true);

      /*
        Backend banne ke baad yeh request email par OTP send karegi.

        Backend URL:
        POST http://localhost:5000/api/auth/send-code

        Expected body:
        {
          email: "customer@example.com",
          acceptMarketing: true
        }
      */

      const response = await fetch(
        `${
          process.env.REACT_APP_API_URL || "http://localhost:5000"
        }/api/auth/send-code`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            acceptMarketing,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send verification code.");
      }

      /*
        Refresh hone ki surat mein email lose na ho,
        isliye sessionStorage mein bhi save kar rahe hain.
      */

      sessionStorage.setItem("verificationEmail", cleanEmail);

      navigate("/verify-code", {
        state: {
          email: cleanEmail,
        },
      });
    } catch (requestError) {
      console.error("Send code error:", requestError);

      if (
        requestError.message === "Failed to fetch" ||
        requestError.message.includes("fetch")
      ) {
        setError(
          "Backend server is not running. We will connect it in the next step.",
        );
      } else {
        setError(
          requestError.message || "Something went wrong. Please try again.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f7f7] px-4 py-10 font-outfit sm:px-6 sm:py-14">
      <section className="mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-[520px] flex-col items-center justify-center">
        {/* Logo */}

        <div className="mb-7 flex justify-center sm:mb-9">
          <img
            src="/Suleman_Logo.png"
            alt="Suleman Fragrances"
            className="h-auto max-h-[105px] w-auto max-w-[230px] object-contain sm:max-w-[270px]"
          />
        </div>

        {/* Login card */}

        <div className="w-full rounded-[24px] border border-neutral-200 bg-white px-5 py-8 shadow-[0_12px_40px_rgba(0,0,0,0.06)] sm:px-10 sm:py-10">
          <div className="text-center">
            <h1 className="text-[30px] font-semibold tracking-[-0.03em] text-neutral-900 sm:text-[34px]">
              Sign in
            </h1>

            <p className="mt-2 text-sm leading-6 text-neutral-500 sm:text-[15px]">
              Sign in or create an account using your email.
            </p>
          </div>

          {/* Shop-style button */}

          <button
            type="button"
            onClick={handleShopButton}
            className="mt-8 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#5433eb] px-5 text-base font-semibold text-white shadow-sm transition duration-200 hover:bg-[#4524d4] focus:outline-none focus:ring-4 focus:ring-[#5433eb]/20 active:scale-[0.99]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-sm font-extrabold text-[#5433eb]">
              S
            </span>

            <span>Continue with Suleman</span>
          </button>

          {/* Divider */}

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-neutral-200" />

            <span className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">
              or
            </span>

            <div className="h-px flex-1 bg-neutral-200" />
          </div>

          {/* Email form */}

          <form onSubmit={handleSubmit} noValidate>
            <label
              htmlFor="customer-email"
              className="mb-2 block text-sm font-medium text-neutral-700"
            >
              Email
            </label>

            <div
              className={`flex h-[56px] overflow-hidden rounded-xl border bg-white transition focus-within:ring-4 ${
                error
                  ? "border-red-500 focus-within:border-red-500 focus-within:ring-red-100"
                  : "border-neutral-300 focus-within:border-neutral-900 focus-within:ring-neutral-900/10"
              }`}
            >
              <input
                ref={emailInputRef}
                id="customer-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);

                  if (error) {
                    setError("");
                  }
                }}
                autoComplete="email"
                placeholder="Email"
                disabled={isLoading}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "email-error" : undefined}
                className="min-w-0 flex-1 bg-transparent px-4 text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400 disabled:cursor-not-allowed disabled:opacity-70"
              />

              <button
                type="submit"
                disabled={isLoading}
                aria-label="Continue with email"
                className="m-[5px] flex w-[46px] shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white transition duration-200 hover:bg-black focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <FiLoader className="animate-spin text-lg" />
                ) : (
                  <FiArrowRight className="text-xl" />
                )}
              </button>
            </div>

            {error && (
              <p
                id="email-error"
                role="alert"
                className="mt-2 text-sm leading-5 text-red-600"
              >
                {error}
              </p>
            )}

            {/* Marketing checkbox */}

            <label className="mt-5 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={acceptMarketing}
                onChange={(event) => setAcceptMarketing(event.target.checked)}
                disabled={isLoading}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded border-neutral-300 accent-neutral-900 disabled:cursor-not-allowed"
              />

              <span className="text-sm leading-5 text-neutral-600">
                Email me with news and offers
              </span>
            </label>
          </form>

          {/* Legal text */}

          <p className="mt-8 text-center text-xs leading-5 text-neutral-500">
            By continuing, you agree to our{" "}
            <a
              href="/terms"
              className="font-medium text-neutral-700 underline underline-offset-2 hover:text-black"
            >
              Terms of Service
            </a>{" "}
            and acknowledge our{" "}
            <a
              href="/privacy-policy"
              className="font-medium text-neutral-700 underline underline-offset-2 hover:text-black"
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>

        {/* Footer text */}

        <p className="mt-6 text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} Suleman Fragrances
        </p>
      </section>
    </main>
  );
};

export default SignIn;
