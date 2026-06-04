import { ReactLenis } from 'lenis/react';
import React, { forwardRef } from 'react';

// Define the structure for your magazines
export interface CollectionMagazine {
  id: string;
  coverUrl: string;
  title: string;
}

interface ComponentProps {
  magazines: CollectionMagazine[];
}

const DigitalCollections = forwardRef<HTMLElement, ComponentProps>(({ magazines }, ref) => {
  // Split magazines into three columns for the grid
  const col1 = magazines.slice(0, 5);
  const col2 = magazines.slice(5, 8);
  const col3 = magazines.slice(8, 13);

  return (
    <ReactLenis root>
      <main className='bg-[#0a0a0a] text-white min-h-screen' ref={ref}>
        {/* Hero Section */}
        <section className='h-screen w-full bg-[#0a0a0a] grid place-content-center sticky top-0'>
          <div className='absolute inset-0 bg-[linear-gradient(to_right,#1f1f1f_1px,transparent_1px),linear-gradient(to_bottom,#1f1f1f_1px,transparent_1px)] bg-[size:54px_54px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]'></div>
          <h1 className='text-5xl md:text-7xl px-8 font-semibold text-center tracking-tight leading-[120%] z-10'>
            ConvoMag AI<br />
            <span className='text-gray-400 font-normal'>Digital Collections</span>
          </h1>
        </section>

        {/* Dynamic Gallery Section */}
        <section className='w-full bg-[#0a0a0a] p-4 relative z-20'>
          <div className='grid grid-cols-1 md:grid-cols-12 gap-4 max-w-7xl mx-auto'>
            {/* Column 1 */}
            <div className='grid gap-4 md:col-span-4 col-span-1 h-fit'>
              {col1.map((mag) => (
                <figure key={mag.id} className='w-full h-96 overflow-hidden rounded-xl'>
                  <img src={mag.coverUrl} alt={mag.title} className='hover:scale-105 transition-transform duration-700 w-full h-full object-cover' />
                </figure>
              ))}
            </div>

            {/* Column 2 (Sticky) - adjusted for mobile so it is not sticky and doesn't overlap */}
            <div className='md:sticky top-4 md:h-screen w-full md:col-span-4 col-span-1 gap-4 grid grid-rows-3 h-[1200px]'>
              {col2.map((mag) => (
                <figure key={mag.id} className='w-full h-full overflow-hidden rounded-xl'>
                  <img src={mag.coverUrl} alt={mag.title} className='h-full w-full object-cover' />
                </figure>
              ))}
            </div>

            {/* Column 3 */}
            <div className='grid gap-4 md:col-span-4 col-span-1 h-fit'>
              {col3.map((mag) => (
                <figure key={mag.id} className='w-full h-96 overflow-hidden rounded-xl'>
                  <img src={mag.coverUrl} alt={mag.title} className='hover:scale-105 transition-transform duration-700 w-full h-full object-cover' />
                </figure>
              ))}
            </div>
          </div>
        </section>
      </main>
    </ReactLenis>
  );
});

DigitalCollections.displayName = 'DigitalCollections';
export default DigitalCollections;
