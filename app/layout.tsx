import "./globals.css";

export const metadata = {
  title: "Pusher Real-Time Messaging Test",
  description: "Test real-time messaging across multiple windows",
};

export default function RootLayout({ children }: { children: any }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
