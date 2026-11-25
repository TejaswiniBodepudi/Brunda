import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF7F2] text-[#1A1817] p-6 text-center space-y-4">
      <h2 className="font-editorial text-3xl font-bold text-stone-900">404 - Page Not Found</h2>
      <p className="text-xs text-stone-600 max-w-sm">The requested Tejstitch fashion page does not exist or has been moved.</p>
      <Link 
        href="/"
        className="px-6 py-2.5 bg-[#1A1817] text-[#FAF7F2] text-xs font-bold rounded-xl shadow hover:bg-stone-800 transition-colors"
      >
        Return to Home
      </Link>
    </div>
  );
}
