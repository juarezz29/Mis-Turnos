import "./globals.css";

export const metadata = { title: "Mis Turnos", description: "Reservas para peluquería" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <main className="mx-auto max-w-md space-y-4 p-4">{children}</main>
      </body>
    </html>
  );
}
