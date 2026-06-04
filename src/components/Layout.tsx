import OrbWithMenu from './OrbWithMenu';


export default function Layout({ children, onNavigate }: { children: React.ReactNode, onNavigate?: (view: string) => void }) {
  
  return (
    <div className="min-h-screen bg-navy-900 text-slate-200 font-body">
      <OrbWithMenu onNavigate={onNavigate || (() => {})} />
      
      {/* Main content */}
      <main className="pt-0 min-h-screen transition-all duration-300 ease-in-out">
        <div className="p-8 pb-32 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
