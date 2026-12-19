import "./globals.css";
export const metadata = {
  title: "STRIKE — Tactical FPS",
  description:
    "Play free-for-all deathmatch with friends or sharpen your aim against bots.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
