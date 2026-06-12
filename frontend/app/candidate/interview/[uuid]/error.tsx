"use client";

import { useEffect } from "react";
import Link from "next/link";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function InterviewError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("Interview page error:", error);
  }, [error]);

  const isInactive = error.message === "Interview is not active";

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-red-950/40 border border-red-900/50 flex items-center justify-center">
            <span className="text-4xl">{isInactive ? "⏸️" : "⚠️"}</span>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">
            {isInactive ? "Entrevista no disponible" : "Algo salió mal"}
          </h1>
          <p className="text-zinc-400 text-sm leading-relaxed">
            {isInactive
              ? "Esta entrevista no está activa en este momento. Por favor contacta a tu reclutador para más información."
              : "Ocurrió un error al cargar la entrevista. Por favor intenta de nuevo o contacta soporte."}
          </p>
        </div>

        {/* Error detail */}
        {!isInactive && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-left">
            <p className="text-xs text-zinc-500 font-mono break-all">{error.message}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {!isInactive && (
            <button
              onClick={reset}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer"
            >
              Intentar de nuevo
            </button>
          )}
          <Link
            href="/"
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-6 py-2.5 rounded-xl text-sm font-semibold transition text-center"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
