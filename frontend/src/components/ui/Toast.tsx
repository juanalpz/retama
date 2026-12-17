import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Alert } from "./Misc";

type Toast = { kind: "error" | "success"; message: string };

const ToastContext = createContext<(kind: Toast["kind"], message: string) => void>(() => {});

// tiempo que queda a la vista en milisegundos
const DURACION = 5000;

/**
 * muestra avisos breves por encima de cualquier pantalla
 * un aviso nuevo reemplaza al anterior
 *
 * @param props contenido de la app
 * @returns el proveedor con el aviso actual
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((kind: Toast["kind"], message: string) => setToast({ kind, message }), []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), DURACION);
    return () => window.clearTimeout(id);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className="fixed inset-x-4 top-4 z-[60] mx-auto max-w-md rounded-xl shadow-lift">
          <Alert kind={toast.kind}>{toast.message}</Alert>
        </div>
      )}
    </ToastContext.Provider>
  );
};

/**
 * da acceso a los avisos desde cualquier componente
 *
 * @returns la funcion que muestra un aviso
 */
export const useToast = () => useContext(ToastContext);
