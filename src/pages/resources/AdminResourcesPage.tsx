import React, { useState } from 'react';
import { Plus, Pencil, Trash2, FileText, Video, Music } from 'lucide-react';
import ResourceEditor from '../../components/resources/ResourceEditor';
import resourcesData from '../../data/resources.json';

const AdminResourcesPage = () => {
  const [resources, setResources] = useState(resourcesData.resources);
  const [showEditor, setShowEditor] = useState(false);
  const [editingResource, setEditingResource] = useState(null);

  const handleSave = (resource) => {
    if (editingResource) {
      setResources(resources.map(r => r.id === resource.id ? resource : r));
    } else {
      setResources([...resources, { ...resource, id: `resource-${Date.now()}` }]);
    }
    setShowEditor(false);
    setEditingResource(null);
  };

  const handleDelete = (id) => {
    setResources(resources.filter(r => r.id !== id));
  };

  const getResourceIcon = (type) => {
    switch (type) {
      case 'blog':
        return <FileText className="w-5 h-5 text-blue-500" />;
      case 'video':
        return <Video className="w-5 h-5 text-red-500" />;
      case 'audio':
        return <Music className="w-5 h-5 text-purple-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">Resources Management</h1>
          <button
            onClick={() => {
              setEditingResource(null);
              setShowEditor(true);
            }}
            className="flex items-center gap-2 bg-seconary-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Resource
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {resources.map(resource => (
            <div
              key={resource.id}
              className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                {getResourceIcon(resource.type)}
                <div>
                  <h3 className="font-medium">{resource.title}</h3>
                  <p className="text-sm text-gray-500">
                    Added by {resource.author} on {new Date(resource.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setEditingResource(resource);
                    setShowEditor(true);
                  }}
                  className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                >
                  <Pencil className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDelete(resource.id)}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showEditor && (
          <ResourceEditor
            resource={editingResource}
            onSave={handleSave}
            onClose={() => {
              setShowEditor(false);
              setEditingResource(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default AdminResourcesPage;