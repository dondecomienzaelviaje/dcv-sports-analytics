import { Brand } from "@/components/layout/Sidebar";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="flex flex-col items-center">
        <div className="mb-8">
          <Brand />
        </div>
        {children}
      </div>
    </div>
  );
}