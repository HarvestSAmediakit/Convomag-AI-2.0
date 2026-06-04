const fs = require('fs');
let code = fs.readFileSync('src/components/Dashboard.tsx', 'utf-8');
code = code.replace(
  /Gemini-04-Flash[\s\S]*?<\/span>[\s\S]*?<\/div>/,
  `Gemini-04-Flash
                              </span>
                              {mag.bookmarks && mag.bookmarks.length > 0 && mag.bookmarks.map(bm => (
                                <button
                                  key={bm.pageIndex}
                                  onClick={(e) => { e.stopPropagation(); onLaunch && onLaunch(mag.id, bm.pageIndex); }}
                                  className="px-3 py-1.5 flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-black rounded-xl uppercase tracking-widest border border-amber-200 transition-all shadow-sm"
                                  title={\`Go to \${bm.title}\`}
                                >
                                  <Bookmark size={10} /> {bm.title}
                                </button>
                              ))}
                           </div>`
);
fs.writeFileSync('src/components/Dashboard.tsx', code);
