'use client';

import React, { useState } from 'react';
import { X, FolderPlus, Trash2 } from 'lucide-react';
import { Project } from '../lib/types';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onCreateProject: (title: string, description: string) => void;
  onDeleteProject: (id: string) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  onClose,
  projects,
  onCreateProject,
  onDeleteProject,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateProject(title.trim(), description.trim());
    setTitle('');
    setDescription('');
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in select-none">
      <div className="bg-[#171717] border border-[#2f2f2f] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">Manage Projects & Workspaces</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-[#252525]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Create New Project Form */}
          <form onSubmit={handleSubmit} className="space-y-3 bg-[#1e1e1e] p-4 rounded-xl border border-[#2c2c2c]">
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Create New Project</h3>
            <div>
              <input
                type="text"
                placeholder="Project Title (e.g. Shopify Store Launch)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#141414] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <input
                type="text"
                placeholder="Short description or notes (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#141414] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={!title.trim()}
              className={`w-full py-2 rounded-xl text-xs font-semibold transition ${
                title.trim()
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  : 'bg-[#2a2a2a] text-zinc-500 cursor-not-allowed'
              }`}
            >
              + Create Project
            </button>
          </form>

          {/* Existing Projects List */}
          <div>
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Existing Projects</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {projects.length === 0 ? (
                <div className="text-xs text-zinc-500 italic">No projects created yet.</div>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 bg-[#1e1e1e] border border-[#2c2c2c] rounded-xl text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{p.title}</div>
                      {p.description && <div className="text-zinc-400 text-[11px] mt-0.5">{p.description}</div>}
                    </div>
                    <button
                      onClick={() => onDeleteProject(p.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-[#282828] rounded-lg transition"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-3 border-t border-[#2a2a2a] bg-[#141414]">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#252525] hover:bg-[#303030] text-zinc-200 rounded-xl text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
