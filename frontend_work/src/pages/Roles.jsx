import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PERMISSIONS = [
  { key: 'view_dashboard', label: 'View Dashboard' },
  { key: 'create_students', label: 'Action: Create Students' },
  { key: 'edit_students', label: 'Action: Edit Students' },
  { key: 'delete_students', label: 'Action: Delete Students' },
  { key: 'export_data', label: 'Action: Export CSV/Excel' },
  { key: 'manage_users', label: 'Action: Manage Users' },
  { key: 'manage_roles', label: 'Action: Manage Roles' },
  { key: 'manage_master_data', label: 'Action: Manage Programs/Zones/Intakes' },
  { key: 'view_reports', label: 'Action: View Reports' },
  { key: 'bulk_action', label: 'Action: Bulk Delete/Edit' },
  { key: 'log_calls', label: 'Action: Log Calls/Visits' },
];

const MENU_ITEMS = [
  { key: 'menu_dashboard', label: 'Menu: Dashboard' },
  { key: 'menu_students', label: 'Menu: All Students' },
  { key: 'menu_my_students', label: 'Menu: My Students' },
  { key: 'menu_pipeline', label: 'Menu: Pipeline' },
  { key: 'menu_leaderboard', label: 'Menu: Leaderboard' },
  { key: 'menu_programs', label: 'Menu: Programs' },
  { key: 'menu_intakes', label: 'Menu: Intakes' },
  { key: 'menu_zones', label: 'Menu: Zones' },
  { key: 'menu_users', label: 'Menu: User Management' },
  { key: 'menu_roles', label: 'Menu: Role Management' },
  { key: 'menu_report', label: 'Menu: Analytics/Report' },
  { key: 'menu_activity_log', label: 'Menu: Activity Log' },
  { key: 'menu_dialer_settings', label: 'Menu: Dialer Settings' },
  { key: 'menu_whatsapp_settings', label: 'Menu: WhatsApp Settings' },
  { key: 'menu_email_settings', label: 'Menu: Email Settings' },
  { key: 'menu_broadcast', label: 'Menu: Voice Broadcast' },
  { key: 'menu_omni_inbox', label: 'Menu: Omni Inbox' },
  { key: 'menu_agent_training', label: 'Menu: AI Agent Training' },
  { key: 'menu_chatbot_settings', label: 'Menu: Chatbot Channels' },
];

const WIDGET_ITEMS = [
  { key: 'widget_stats', label: 'Widget: Top Stats Overview' },
  { key: 'widget_priority_desk', label: 'Widget: Priority Desk (Tasks/Follow-ups)' },
  { key: 'widget_pipeline', label: 'Widget: Lead Pipeline' },
  { key: 'widget_campus_coverage', label: 'Widget: Campus Coverage' },
  { key: 'widget_interest_analysis', label: 'Widget: Lead Interest Analysis' },
  { key: 'widget_program_hotspots', label: 'Widget: Program Hotspots' },
  { key: 'widget_visit_velocity', label: 'Widget: Visit Velocity' },
  { key: 'widget_lead_sources', label: 'Widget: Lead Sources Distribution' },
  { key: 'widget_interaction_sentiment', label: 'Widget: AI Interaction Sentiment' },
  { key: 'widget_chatbot_stats', label: 'Widget: Bot Analysis Stats' },
  { key: 'widget_academic_levels', label: 'Widget: Academic Level Distribution' },
  { key: 'widget_level_breakdown', label: 'Widget: Level Breakdown' },
  { key: 'widget_my_students', label: 'Widget: My Students Table' },
  { key: 'widget_search', label: 'Widget: Student Search' },
  { key: 'widget_add_student', label: 'Widget: Add Lead Button' },
  { key: 'widget_quick_actions', label: 'Widget: Quick Actions Buttons' },
  { key: 'widget_leaderboard', label: 'Widget: Performance Leaderboard' },
  { key: 'widget_program_summary', label: 'Widget: Program Perf. Summary' },
  { key: 'widget_program_summary_table', label: 'Widget: Program Perf. Table' },
  { key: 'widget_counselor_program_summary', label: 'Widget: Individual Program Perf.' },
  { key: 'widget_callcenter_summary', label: 'Widget: Call Center Table' },
  { key: 'widget_agent_summary', label: 'Widget: Agent Group Widget' },
  { key: 'widget_counselor_summary', label: 'Widget: Counselor Table' },
  { key: 'widget_system_status', label: 'Widget: Admin System Status' },
  { key: 'widget_callcenter_individual', label: 'Widget: Call Center Individual Dashboard' },
  { key: 'widget_agent_individual', label: 'Widget: Agent Individual Dashboard' },
  { key: 'widget_department_performance', label: 'Widget: Dept. Performance Analysis' },
  { key: 'widget_admission_performance', label: 'Widget: Admission Performance Tracking' },
  { key: 'widget_my_performance', label: 'Widget: Personal Achievement Tracker' },
  { key: 'widget_weekly_goals', label: 'Widget: Weekly Goals & Targets' },
  { key: 'widget_achievement_journey', label: 'Widget: Achievement Journey Summary' },
  { key: 'widget_recent_activity', label: 'Widget: Recent Activity Log' },
  { key: 'widget_supervisor_command_center', label: 'Widget: Call Center Supervisor Command Center' },
];

function Roles() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [formData, setFormData] = useState({ name: '', description: '', permissions: [] });
  const [editingRole, setEditingRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const widgetsInOrder = formData.permissions.filter(p => p.startsWith('widget_'));
    const draggedWidgetKey = widgetsInOrder[draggedIndex];
    const targetWidgetKey = widgetsInOrder[index];

    const newPerms = [...formData.permissions];
    const draggedIdxInPerms = newPerms.indexOf(draggedWidgetKey);
    const targetIdxInPerms = newPerms.indexOf(targetWidgetKey);

    newPerms.splice(draggedIdxInPerms, 1);
    const newTargetIdxInPerms = newPerms.indexOf(targetWidgetKey);
    newPerms.splice(newTargetIdxInPerms + (index > draggedIndex ? 1 : 0), 0, draggedWidgetKey);

    setFormData(prev => ({ ...prev, permissions: newPerms }));
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) setUser(JSON.parse(rawUser));
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const res = await axios.get('/api/roles', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setRoles(res.data);
    } catch (err) {
      console.error('Failed to load roles', err);
    }
  };

  const resetForm = () => {
    setEditingRole(null);
    setFormData({ name: '', description: '', permissions: [] });
  };

  const togglePermission = (key) => {
    setFormData((prev) => {
      const hasPermission = prev.permissions.includes(key);
      return {
        ...prev,
        permissions: hasPermission
          ? prev.permissions.filter((permission) => permission !== key)
          : [...prev.permissions, key],
      };
    });
  };

  const handleEdit = (role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description || '',
      permissions: Array.isArray(role.permissions) ? role.permissions : [],
    });
  };

  const handleDelete = async (role) => {
    if (!window.confirm(`Delete role "${role.name}"? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/roles/${role.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      fetchRoles();
      if (editingRole?.id === role.id) resetForm();
    } catch (error) {
      console.error('Failed to delete role', error);
      alert('Unable to delete role.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.name.trim()) {
      return alert('Role name is required.');
    }
    setLoading(true);
    try {
      if (editingRole) {
        await axios.put(`/api/roles/${editingRole.id}`, formData, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
      } else {
        await axios.post('/api/roles', formData, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
      }
      resetForm();
      fetchRoles();
    } catch (err) {
      console.error('Failed to save role', err);
      alert('Could not save role. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canManageRoles = user?.role === 'Admin' || (user?.permissions && (user.permissions.includes('manage_roles') || user.permissions.includes('menu_roles')));

  if (!canManageRoles) {
    return (
      <div className="p-8 font-sans bg-white min-h-screen">
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-8 max-w-3xl mx-auto">
          <h1 className="text-2xl font-semibold mb-2">Access Denied</h1>
          <p>You do not have permission to manage roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 font-sans bg-white min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Role Management</h1>
          <p className="text-sm text-gray-600 mt-1">Create roles and assign custom actions for each category of system users.</p>
        </div>
        <button onClick={() => navigate('/users')} className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded shadow-sm">
          Back to User Management
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Roles</h2>
            <span className="text-sm text-gray-500">{roles.length} roles defined</span>
          </div>

          {roles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-gray-700">
              No roles configured yet. Create a role on the right to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Permissions</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {roles.map((role) => (
                    <tr key={role.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 text-sm font-medium text-gray-900">{role.name}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {Array.isArray(role.permissions) && role.permissions.length > 0
                          ? role.permissions.map((perm) => {
                              const action = PERMISSIONS.find((item) => item.key === perm) || MENU_ITEMS.find((item) => item.key === perm) || WIDGET_ITEMS.find((item) => item.key === perm);
                              return (
                                <span key={perm} className="inline-flex items-center rounded-full bg-indigo-100 text-indigo-700 text-xs px-2 py-1 mr-1 mb-1">
                                  {action?.label || perm}
                                </span>
                              );
                            })
                          : <span className="text-xs text-gray-500">No actions assigned</span>}
                      </td>
                      <td className="px-4 py-4 text-right text-sm font-medium space-x-2">
                        <button onClick={() => handleEdit(role)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded text-xs">Edit</button>
                        <button onClick={() => handleDelete(role)} className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-1 rounded text-xs">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">{editingRole ? 'Update Role' : 'Create New Role'}</h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Role Name</label>
              <input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Agent, Counselor"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                placeholder="Add a short description for this role"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Assign Actions</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISSIONS.map((permission) => (
                  <label key={permission.key} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:border-indigo-300 transition">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(permission.key)}
                      onChange={() => togglePermission(permission.key)}
                      className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{permission.label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 mt-4">Assign Menus to Show</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {MENU_ITEMS.map((menu) => (
                  <label key={menu.key} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:border-pink-300 transition">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(menu.key)}
                      onChange={() => togglePermission(menu.key)}
                      className="h-4 w-4 text-pink-600 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{menu.label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 mt-4">Assign Dashboard Widgets</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {WIDGET_ITEMS.map((widget) => (
                  <label key={widget.key} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:border-blue-300 transition">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(widget.key)}
                      onChange={() => togglePermission(widget.key)}
                      className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{widget.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Widget Ranking Section */}
            {formData.permissions.filter(p => p.startsWith('widget_')).length > 0 && (
              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Rank / Order Dashboard Widgets</label>
                <p className="text-xs text-slate-500 mb-3">Arrange the order in which widgets appear on the dashboard. The top-most widget will render first.</p>
                <div className="space-y-2">
                  {(() => {
                    const widgetsInOrder = formData.permissions.filter(p => p.startsWith('widget_'));
                    return widgetsInOrder.map((widgetKey, index) => {
                      const widgetItem = WIDGET_ITEMS.find(w => w.key === widgetKey);
                      return (
                        <div 
                          key={widgetKey} 
                          draggable
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDragEnd={handleDragEnd}
                          className={`flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm cursor-grab active:cursor-grabbing hover:bg-slate-50 transition-all duration-150 ${draggedIndex === index ? 'opacity-40 border-dashed border-indigo-400 bg-indigo-50/10' : ''}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className="text-slate-400 cursor-grab active:cursor-grabbing">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" />
                              </svg>
                            </div>
                            <span className="text-xs font-semibold text-slate-700">
                              {index + 1}. {widgetItem?.label?.replace('Widget: ', '') || widgetKey}
                            </span>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => {
                                const newPerms = [...formData.permissions];
                                const currentIdx = newPerms.indexOf(widgetKey);
                                const prevWidgetKey = widgetsInOrder[index - 1];
                                const prevIdx = newPerms.indexOf(prevWidgetKey);
                                newPerms[currentIdx] = prevWidgetKey;
                                newPerms[prevIdx] = widgetKey;
                                setFormData(prev => ({ ...prev, permissions: newPerms }));
                              }}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded text-[10px] font-bold text-slate-600 transition"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              disabled={index === widgetsInOrder.length - 1}
                              onClick={() => {
                                const newPerms = [...formData.permissions];
                                const currentIdx = newPerms.indexOf(widgetKey);
                                const nextWidgetKey = widgetsInOrder[index + 1];
                                const nextIdx = newPerms.indexOf(nextWidgetKey);
                                newPerms[currentIdx] = nextWidgetKey;
                                newPerms[nextIdx] = widgetKey;
                                setFormData(prev => ({ ...prev, permissions: newPerms }));
                              }}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded text-[10px] font-bold text-slate-600 transition"
                            >
                              ▼
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center gap-3 pt-4 border-t border-gray-200">
              {editingRole && (
                <button type="button" onClick={resetForm} className="text-sm text-gray-600 hover:text-gray-900">
                  Cancel edit
                </button>
              )}
              <button type="submit" disabled={loading} className="ml-auto bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-5 py-3 text-sm font-semibold transition disabled:opacity-60">
                {editingRole ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Roles;
