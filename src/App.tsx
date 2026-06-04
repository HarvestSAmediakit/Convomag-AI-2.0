/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import Dashboard from "./components/Dashboard";
import Reader from "./components/Reader";
import MagazineManager from "./components/MagazineManager";
import EnrichmentLab from "./components/EnrichmentLab";
import Layout from "./components/Layout";
import OnboardingGuide from "./components/OnboardingGuide";
import type { Magazine } from "./types";
import { safeReadJsonResponse } from "./lib/utils";
import { PageContentProvider } from "./contexts/PageContentContext";

enum ViewMode {
  DASHBOARD,
  MANAGER,
  READER,
  ENRICHMENT,
  SETUP
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [selectedMagId, setSelectedMagId] = useState<string | null>(null);
  const [selectedMag, setSelectedMag] = useState<Magazine | null>(null);
  const [magazines, setMagazines] = useState<Magazine[]>([]);
  const [initialReaderPage, setInitialReaderPage] = useState<number>(0);

  const [isSaving, setIsSaving] = useState(false);

  // We need to fetch/access the magazine data in App to pass it down
  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/^\/v\/([^\/]+)/);
    if (match && match[1]) {
      setSelectedMagId(match[1]);
      setViewMode(ViewMode.READER);
    } else if (window.location.hash === '#setup') {
      setViewMode(ViewMode.SETUP);
    }
  }, []);

  useEffect(() => {
    if (selectedMagId) {
      const mag = magazines.find(m => m.id === selectedMagId);
      if (mag) {
        setSelectedMag(mag);
      } else {
        fetch(`/api/magazines/${selectedMagId}`)
          .then(res => safeReadJsonResponse(res))
          .then(data => {
            setSelectedMag(data.magazine || data);
          })
          .catch(err => console.error(err));
      }
    }
  }, [selectedMagId, magazines]);

  const handleSelectMagFromLibrary = (id: string) => {
    setSelectedMagId(id);
    setViewMode(ViewMode.MANAGER);
  };

  const handleLaunchReader = (id: string, page = 0) => {
    setSelectedMagId(id);
    setInitialReaderPage(page);
    setViewMode(ViewMode.READER);
  };

  const handleLaunchEnrichment = (id: string) => {
    setSelectedMagId(id);
    setViewMode(ViewMode.ENRICHMENT);
  };

  const handleBackToDashboard = () => {
    setViewMode(ViewMode.DASHBOARD);
    setSelectedMagId(null);
    setSelectedMag(null);
  };

  const handleBackToManager = () => {
    setViewMode(ViewMode.MANAGER);
  };

  const handleRenameMag = async (id: string, newTitle: string) => {
    handleUpdateMagazine(id, { title: newTitle });
  };

  const handleUpdateMagazine = async (id: string, updates: Partial<Magazine>) => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/magazines/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        const updatedFields = await safeReadJsonResponse(res);
        setMagazines(prev => prev.map(m => m.id === id ? { ...m, ...updatedFields } : m));
        if (selectedMag && selectedMag.id === id) {
          setSelectedMag({ ...selectedMag, ...updatedFields });
        }
      }
    } catch (err) {
      console.error("Update Error:", err);
    } finally {
      // Small artificial delay to see the saving indicator clearly
      setTimeout(() => setIsSaving(false), 800);
    }
  };

  const handleDeleteMag = async (id: string) => {
    try {
      const res = await fetch(`/api/magazines/${id}`, { method: "DELETE" });
      if (res.ok) {
        setMagazines(prev => prev.filter(m => m.id !== id));
        handleBackToDashboard();
      }
    } catch (err) {
      console.error("Delete Error:", err);
    }
  };

  const handleExportMag = async (id: string) => {
    try {
      const res = await fetch(`/api/magazines/${id}/export`);
      if (res.ok) {
        const data = await safeReadJsonResponse(res);
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `convomag-${id}-export.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Export Error:", err);
    }
  };

  const handleUpdateBinary = async (id: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/magazines/${id}`, {
        method: "PUT",
        body: formData
      });
      if (res.ok) {
        alert("Publication binary successfully updated and re-indexed.");
        // Refresh detail
        if (selectedMagId === id) {
           handleSelectMagFromLibrary(id);
        }
      }
    } catch (err) {
      console.error("Update Binary Error:", err);
    }
  };

  const handleNavigation = (view: string) => {
    if (view === 'dashboard') {
      window.location.hash = '';
      setViewMode(ViewMode.DASHBOARD);
    } else if (view === 'setup') {
      window.location.hash = 'setup';
      setViewMode(ViewMode.SETUP);
    }
  };

  let content;
  if (viewMode === ViewMode.READER && selectedMagId) {
    content = <Reader magazineId={selectedMagId} onBack={handleBackToManager} onHome={handleBackToDashboard} onEnrich={handleLaunchEnrichment} initialPage={initialReaderPage} />;
  } else if (viewMode === ViewMode.ENRICHMENT && selectedMagId) {
    content = <EnrichmentLab magazineId={selectedMagId} onBack={handleBackToManager} />;
  } else if (viewMode === ViewMode.MANAGER && selectedMag) {
    content = (
      <MagazineManager 
        magazine={selectedMag} 
        isSaving={isSaving}
        onBack={handleBackToDashboard} 
        onLaunch={handleLaunchReader}
        onEnrich={handleLaunchEnrichment}
        onDelete={handleDeleteMag}
        onRename={handleRenameMag}
        onExport={handleExportMag}
        onUpdateBinary={handleUpdateBinary}
        onUpdateDomain={(id, domain) => handleUpdateMagazine(id, { custom_domain: domain })}
      />
    );
  } else if (viewMode === ViewMode.SETUP) {
    content = <OnboardingGuide />;
  } else {
    content = (
      <Dashboard 
        onSelectMag={handleSelectMagFromLibrary} 
        onMagazinesLoaded={setMagazines}
        onLaunch={handleLaunchReader}
      />
    );
  }

  return (
    <PageContentProvider>
      <Layout onNavigate={handleNavigation}>
        {content}
      </Layout>
    </PageContentProvider>
  );
}

