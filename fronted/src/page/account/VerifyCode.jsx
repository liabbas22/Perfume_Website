import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiCheck,
  FiLoader,
  FiRefreshCw,
} from "react-icons/fi";

const CODE_LENGTH = 6;
const RESEND_TIME = 60;

const VerifyCode = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const inputRefs = useRef([]);

  const email = useMemo(() => {
    return (
      location.state?.email ||
      sessionStorage.getItem("verificationEmail") ||
      ""
    );
  }, [location.state]);

  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_TIME);

  useEffect(() => {
    if (!email) {
      navigate("/signin", { replace: true });
      return;
    }

    inputRefs.current[0]?.focus();
  }, [email, navigate]);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((currentValue) => currentValue - 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const verificationCode = code.join("");

  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);

    setCode((currentCode) => {
      const updatedCode = [...currentCode];
      updatedCode[index] = digit;
      return updatedCode;
    });

    setError("");
    setMessage("");

    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace") {
      if (!code[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }

      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();

    const pastedCode = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    if (!pastedCode) return;

    const updatedCode = Array(CODE_LENGTH).fill("");

    pastedCode.split("").forEach((digit, index) => {
      updatedCode[index] = digit;
    });

    setCode(updatedCode);
    setError("");

    const nextIndex = Math.min(pastedCode.length, CODE_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (verificationCode.length !== CODE_LENGTH) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    try {
      setIsVerifying(true);

      const response = await fetch(
        `${
          process.env.REACT_APP_API_URL || "http://localhost:5000"
        }/api/auth/verify-code`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            code: verificationCode,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "The verification code is incorrect."
        );
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem(
        "customer",
        JSON.stringify(data.user || { email })
      );

      sessionStorage.removeItem("verificationEmail");

      navigate("/account/orders", {
        replace: true,
      });
    } catch (requestError) {
      console.error("Verify code error:", requestError);

      if (
        requestError.message === "Failed to fetch" ||
        requestError.message.toLowerCase().includes("fetch")
      ) {
        setError(
          "Backend server is not running. We will create it in the next step."
        );
      } else {
        setError(
          requestError.message ||
            "Unable to verify the code. Please try again."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending) return;

    setError("");
    setMessage("");

    try {
      setIsResending(true);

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
            email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to resend the verification code."
        );
      }

      setCode(Array(CODE_LENGTH).fill(""));
      setSecondsLeft(RESEND_TIME);
      setMessage("A new verification code has been sent.");
      inputRefs.current[0]?.focus();
    } catch (requestError) {
      console.error("Resend code error:", requestError);

      if (
        requestError.message === "Failed to fetch" ||
        requestError.message.toLowerCase().includes("fetch")
      ) {
        setError("Backend server is not running.");
      } else {
        setError(
          requestError.message ||
            "Unable to resend the code. Please try again."
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeEmail = () => {
    sessionStorage.removeItem("verificationEmail");
    navigate("/signin");
  };

  return (
    <main className="min-h-screen bg-[#f7f7f7] px-4 py-10 font-outfit sm:px-6 sm:py-14">
      <section className="mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-[520px] flex-col items-center justify-center">
        <div className="mb-7 flex justify-center sm:mb-9">
          <img
            src="/Suleman_Logo.png"
            alt="Suleman Fragrances"
            className="h-auto max-h-[105px] w-auto max-w-[230px] object-contain sm:max-w-[270px]"
          />
        </div>

        <div className="w-full rounded-[24px] border border-neutral-200 bg-white px-5 py-8 shadow-[0_12px_40px_rgba(0,0,0,0.06)] sm:px-10 sm:py-10">
          <button
            type="button"
            onClick={handleChangeEmail}
            className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-neutral-600 transition hover:text-black"
          >
            <FiArrowLeft />
            Back
          </button>

          <div className="text-center">
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-neutral-900 sm:text-[34px]">
              Enter verification code
            </h1>

            <p className="mx-auto mt-3 max-w-[390px] text-sm leading-6 text-neutral-500 sm:text-[15px]">
              We sent a 6-digit verification code to
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-neutral-800">
              {email}
            </p>
          </div>

          <form onSubmit={handleVerify} className="mt-8">
            <div
              className="flex justify-center gap-2 sm:gap-3"
              onPaste={handlePaste}
            >
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={
                    index === 0 ? "one-time-code" : "off"
                  }
                  maxLength={1}
                  value={digit}
                  disabled={isVerifying}
                  onChange={(event) =>
                    handleChange(index, event.target.value)
                  }
                  onKeyDown={(event) =>
                    handleKeyDown(index, event)
                  }
                  aria-label={`Verification code digit ${index + 1}`}
                  className={`h-12 w-10 rounded-xl border text-center text-xl font-semibold text-neutral-900 outline-none transition sm:h-14 sm:w-12 ${
                    error
                      ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                      : "border-neutral-300 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                />
              ))}
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 text-center text-sm leading-5 text-red-600"
              >
                {error}
              </p>
            )}

            {message && (
              <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm leading-5 text-green-700">
                <FiCheck />
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={
                isVerifying ||
                verificationCode.length !== CODE_LENGTH
              }
              className="mt-7 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 text-base font-semibold text-white transition duration-200 hover:bg-black focus:outline-none focus:ring-4 focus:ring-neutral-900/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <FiLoader className="animate-spin text-lg" />
                  Verifying...
                </>
              ) : (
                "Continue"
              )}
            </button>
          </form>

          <div className="mt-7 text-center">
            <p className="text-sm text-neutral-500">
              Didn&apos;t receive the code?
            </p>

            <button
              type="button"
              onClick={handleResend}
              disabled={secondsLeft > 0 || isResending}
              className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-neutral-900 underline underline-offset-4 transition hover:text-black disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
            >
              {isResending && (
                <FiRefreshCw className="animate-spin" />
              )}

              {secondsLeft > 0
                ? `Resend code in ${secondsLeft}s`
                : "Resend code"}
            </button>
          </div>

          <button
            type="button"
            onClick={handleChangeEmail}
            className="mt-7 w-full text-center text-sm font-medium text-neutral-500 transition hover:text-black"
          >
            Use a different email address
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} Suleman Fragrances
        </p>
      </section>
    </main>
  );
};

export default VerifyCode;