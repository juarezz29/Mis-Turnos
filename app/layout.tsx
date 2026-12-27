import "./globals.css";
import ThemeToggle from "./ThemeToggle";

export const metadata = { title: "Mis Turnos", description: "Reservas para peluquería" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="mx-auto flex max-w-md justify-end px-4 pt-3">
          <ThemeToggle />
        </div>
        <main className="mx-auto max-w-md space-y-4 p-4">{children}</main>
      </body>
    </html>
  );
}
