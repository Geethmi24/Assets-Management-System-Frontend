import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useCategories } from '../context/CategoriesContext';
import { Trash2, Edit2, Plus } from 'lucide-react';

const CategoryManagement = () => {
  const {
    companies,
    divisions,
    brands,
    warrantyCompanies,
    billCompanies,
    loading,
    addCompany,
    updateCompany,
    deleteCompany,
    addDivision,
    updateDivision,
    deleteDivision,
    addBrand,
    updateBrand,
    deleteBrand,
    addWarrantyCompany,
    updateWarrantyCompany,
    deleteWarrantyCompany,
    addBillCompany,
    updateBillCompany,
    deleteBillCompany,
    fetchCategories,
  } = useCategories();

  const [savingCompany, setSavingCompany] = useState(false);
  const [savingDivision, setSavingDivision] = useState(false);
  const [savingBrand, setSavingBrand] = useState(false);
  const [savingWarrantyCompany, setSavingWarrantyCompany] = useState(false);
  const [savingBillCompany, setSavingBillCompany] = useState(false);

  const [activeTab, setActiveTab] = useState('company');
  const [editingCompanyId, setEditingCompanyId] = useState(null);
  const [editingDivisionId, setEditingDivisionId] = useState(null);
  const [editingBrandId, setEditingBrandId] = useState(null);
  const [editingWarrantyCompanyId, setEditingWarrantyCompanyId] = useState(null);
  const [editingBillCompanyId, setEditingBillCompanyId] = useState(null);

  // Form states
  const [companyForm, setCompanyForm] = useState({ name: '', description: '' });
  const [divisionForm, setDivisionForm] = useState({ name: '', description: '', companyId: '' });
  const [brandForm, setBrandForm] = useState({ name: '', description: '' });
  const [warrantyCompanyForm, setWarrantyCompanyForm] = useState({ name: '', description: '' });
  const [billCompanyForm, setBillCompanyForm] = useState({ name: '', description: '' });

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // COMPANY HANDLERS
  const handleAddCompany = async (e) => {
    e.preventDefault();
    if (!companyForm.name.trim() || !companyForm.description.trim()) {
      toast.error('Company name and description are required');
      return;
    }
    setSavingCompany(true);
    try {
      if (editingCompanyId) {
        await updateCompany(editingCompanyId, companyForm.name, companyForm.description);
        setEditingCompanyId(null);
        toast.success('Company updated successfully');
      } else {
        await addCompany(companyForm.name, companyForm.description);
        toast.success('Company saved successfully');
      }
      try {
        await fetchCategories();
      } catch (err) {
        // non-fatal
      }
      setCompanyForm({ name: '', description: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save company');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleEditCompany = (company) => {
    setEditingCompanyId(company._id);
    setEditingDivisionId(null);
    setEditingBrandId(null);
    setCompanyForm({ name: company.companyName, description: company.description });
  };

  const handleDeleteCompany = async (id) => {
    if (window.confirm('Are you sure you want to delete this company?')) {
      try {
        await deleteCompany(id);
      } catch (error) {
        // Error toast is already shown by context
      }
    }
  };

  // DIVISION HANDLERS
  const handleAddDivision = async (e) => {
    e.preventDefault();
    if (!divisionForm.name.trim()) {
      toast.error('Division name is required');
      return;
    }

    if (!divisionForm.companyId) {
      toast.error('Please select a company for the division');
      return;
    }

    setSavingDivision(true);
    try {
      if (editingDivisionId) {
        await updateDivision(editingDivisionId, divisionForm.name, divisionForm.description, divisionForm.companyId);
        setEditingDivisionId(null);
        toast.success('Division updated successfully');
      } else {
        await addDivision(divisionForm.name, divisionForm.description, divisionForm.companyId);
        toast.success('Division saved successfully');
      }
      try {
        await fetchCategories();
      } catch (err) {
        // non-fatal
      }
      setDivisionForm({ name: '', description: '', companyId: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save division');
    } finally {
      setSavingDivision(false);
    }
  };

  const handleEditDivision = (division) => {
    setEditingDivisionId(division._id);
    setEditingCompanyId(null);
    setEditingBrandId(null);
    setDivisionForm({
      name: division.divisionName,
      description: division.description,
      companyId: division.company || division.companyId || '',
    });
  };

  const handleDeleteDivision = async (id) => {
    if (window.confirm('Are you sure you want to delete this division?')) {
      try {
        await deleteDivision(id);
      } catch (error) {
        // Error toast is already shown by context
      }
    }
  };

  // BRAND HANDLERS
  const handleAddBrand = async (e) => {
    e.preventDefault();
    if (!brandForm.name.trim()) {
      toast.error('Brand name is required');
      return;
    }
    setSavingBrand(true);
    try {
      if (editingBrandId) {
        await updateBrand(editingBrandId, brandForm.name, brandForm.description);
        setEditingBrandId(null);
        toast.success('Brand updated successfully');
      } else {
        await addBrand(brandForm.name, brandForm.description);
        toast.success('Brand saved successfully');
      }
      try {
        await fetchCategories();
      } catch (err) {
        // non-fatal
      }
      setBrandForm({ name: '', description: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save brand');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleEditBrand = (brand) => {
    setEditingBrandId(brand._id);
    setEditingCompanyId(null);
    setEditingDivisionId(null);
    setBrandForm({ name: brand.brandName, description: brand.description });
  };

  const handleDeleteBrand = async (id) => {
    if (window.confirm('Are you sure you want to delete this brand?')) {
      try {
        await deleteBrand(id);
      } catch (error) {
        // Error toast is already shown by context
      }
    }
  };

  // WARRANTY COMPANY HANDLERS
  const handleAddWarrantyCompany = async (e) => {
    e.preventDefault();
    if (!warrantyCompanyForm.name.trim()) {
      toast.error('Warranty company name is required');
      return;
    }
    setSavingWarrantyCompany(true);
    try {
      if (editingWarrantyCompanyId) {
        await updateWarrantyCompany(editingWarrantyCompanyId, warrantyCompanyForm.name, warrantyCompanyForm.description);
        setEditingWarrantyCompanyId(null);
        toast.success('Warranty company updated successfully');
      } else {
        await addWarrantyCompany(warrantyCompanyForm.name, warrantyCompanyForm.description);
        toast.success('Warranty company saved successfully');
      }
      try {
        await fetchCategories();
      } catch (err) {
        // non-fatal
      }
      setWarrantyCompanyForm({ name: '', description: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save warranty company');
    } finally {
      setSavingWarrantyCompany(false);
    }
  };

  const handleEditWarrantyCompany = (company) => {
    setEditingWarrantyCompanyId(company._id);
    setEditingCompanyId(null);
    setEditingDivisionId(null);
    setEditingBrandId(null);
    setWarrantyCompanyForm({ name: company.warrantyCompanyName, description: company.description });
  };

  const handleDeleteWarrantyCompany = async (id) => {
    if (window.confirm('Are you sure you want to delete this warranty company?')) {
      try {
        await deleteWarrantyCompany(id);
      } catch (error) {
        // Error toast is already shown by context
      }
    }
  };

  // BILL COMPANY HANDLERS
  const handleAddBillCompany = async (e) => {
    e.preventDefault();
    if (!billCompanyForm.name.trim()) {
      toast.error('Bill company name is required');
      return;
    }
    setSavingBillCompany(true);
    try {
      if (editingBillCompanyId) {
        await updateBillCompany(editingBillCompanyId, billCompanyForm.name, billCompanyForm.description);
        setEditingBillCompanyId(null);
        toast.success('Bill company updated successfully');
      } else {
        await addBillCompany(billCompanyForm.name, billCompanyForm.description);
        toast.success('Bill company saved successfully');
      }
      try {
        await fetchCategories();
      } catch (err) {
        // non-fatal
      }
      setBillCompanyForm({ name: '', description: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save bill company');
    } finally {
      setSavingBillCompany(false);
    }
  };

  const handleEditBillCompany = (company) => {
    setEditingBillCompanyId(company._id);
    setEditingCompanyId(null);
    setEditingDivisionId(null);
    setEditingBrandId(null);
    setBillCompanyForm({ name: company.billCompanyName, description: company.description });
  };

  const handleDeleteBillCompany = async (id) => {
    if (window.confirm('Are you sure you want to delete this bill company?')) {
      try {
        await deleteBillCompany(id);
      } catch (error) {
        // Error toast is already shown by context
      }
    }
  };

  const resetForms = () => {
    setCompanyForm({ name: '', description: '' });
    setDivisionForm({ name: '', description: '', companyId: '' });
    setBrandForm({ name: '', description: '' });
    setWarrantyCompanyForm({ name: '', description: '' });
    setBillCompanyForm({ name: '', description: '' });
    setEditingCompanyId(null);
    setEditingDivisionId(null);
    setEditingBrandId(null);
    setEditingWarrantyCompanyId(null);
    setEditingBillCompanyId(null);
  };

  if (loading && companies.length === 0 && divisions.length === 0 && brands.length === 0) {
    return <div className="text-center text-text-secondary">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-neon-blue">Category Management</h1>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-cards-gray pb-4">
        {[
          { id: 'company', label: 'Company Management' },
          { id: 'division', label: 'Division Management' },
          { id: 'brand', label: 'Brand Management' },
          { id: 'warranty', label: 'Warranty Company' },
          { id: 'bill', label: 'Bill Company' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              resetForms();
            }}
            className={`px-4 py-2 rounded-full font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-neon-blue text-bg-main shadow-lg shadow-neon-blue/20'
                : 'bg-bg-main text-text-secondary hover:bg-slate-800 hover:text-text-main'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Section */}
        <div className="lg:col-span-1">
          <div className="glassmorphism p-6 rounded-lg">
            <h2 className="text-xl font-bold text-text-main mb-4">
              {activeTab === 'company'
                ? editingCompanyId
                  ? 'Edit Company'
                  : 'Add Company'
                : activeTab === 'division'
                ? editingDivisionId
                  ? 'Edit Division'
                  : 'Add Division'
                : editingBrandId
                ? 'Edit Brand'
                : 'Add Brand'}
            </h2>

            {/* COMPANY FORM */}
            {activeTab === 'company' && (
              <form onSubmit={handleAddCompany} className="space-y-4">
                <p className="text-sm text-text-secondary">Enter the company name and description, then click Save Company.</p>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={companyForm.name}
                    onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                    placeholder="Enter company name"
                    required
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Description
                  </label>
                  <textarea
                    value={companyForm.description}
                    onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                    placeholder="Enter company description"
                    required
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                    rows="3"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={savingCompany || !companyForm.name.trim() || !companyForm.description.trim()}
                    className={`flex-1 bg-neon-blue text-bg-main font-medium py-2 rounded-lg transition-all ${savingCompany || !companyForm.name.trim() || !companyForm.description.trim() ? 'opacity-60 cursor-not-allowed' : 'hover:bg-opacity-80'}`}
                  >
                    <Plus size={16} className="inline mr-2" />
                    {savingCompany ? 'Saving...' : 'Save Company'}
                  </button>
                  {(!companyForm.name.trim() || !companyForm.description.trim()) && (
                    <p className="text-sm text-text-secondary">
                      Fill both Company Name and Description to enable submit.
                    </p>
                  )}
                  {editingCompanyId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForms();
                      }}
                      className="flex-1 bg-cards-gray text-text-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* DIVISION FORM */}
            {activeTab === 'division' && (
              <form onSubmit={handleAddDivision} className="space-y-4">
                <p className="text-sm text-text-secondary">Choose a company, enter the division information, and click Save Division.</p>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Company *
                  </label>
                  <select
                    value={divisionForm.companyId}
                    onChange={(e) => setDivisionForm({ ...divisionForm, companyId: e.target.value })}
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-neon-blue"
                  >
                    <option value="">Select company</option>
                    {companies.map((company) => (
                      <option key={company._id} value={company._id}>
                        {company.companyName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Division Name *
                  </label>
                  <input
                    type="text"
                    value={divisionForm.name}
                    onChange={(e) => setDivisionForm({ ...divisionForm, name: e.target.value })}
                    placeholder="Enter division name"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Description
                  </label>
                  <textarea
                    value={divisionForm.description}
                    onChange={(e) => setDivisionForm({ ...divisionForm, description: e.target.value })}
                    placeholder="Enter division description"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                    rows="3"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingDivision}
                    className={`flex-1 bg-neon-blue text-bg-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all ${savingDivision ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    <Plus size={16} className="inline mr-2" />
                    {savingDivision ? 'Saving...' : 'Save Division'}
                  </button>
                  {editingDivisionId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForms();
                      }}
                      className="flex-1 bg-cards-gray text-text-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* BRAND FORM */}
            {activeTab === 'brand' && (
              <form onSubmit={handleAddBrand} className="space-y-4">
                <p className="text-sm text-text-secondary">Enter a new brand name and description, then click Save Brand.</p>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    value={brandForm.name}
                    onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                    placeholder="Enter brand name"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Description
                  </label>
                  <textarea
                    value={brandForm.description}
                    onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })}
                    placeholder="Enter brand description"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                    rows="3"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingBrand}
                    className={`flex-1 bg-neon-blue text-bg-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all ${savingBrand ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    <Plus size={16} className="inline mr-2" />
                    {savingBrand ? 'Saving...' : 'Save Brand'}
                  </button>
                  {editingBrandId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForms();
                      }}
                      className="flex-1 bg-cards-gray text-text-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* WARRANTY COMPANY FORM */}
            {activeTab === 'warranty' && (
              <form onSubmit={handleAddWarrantyCompany} className="space-y-4">
                <p className="text-sm text-text-secondary">Enter warranty company name and description, then click Save.</p>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Warranty Company Name *
                  </label>
                  <input
                    type="text"
                    value={warrantyCompanyForm.name}
                    onChange={(e) => setWarrantyCompanyForm({ ...warrantyCompanyForm, name: e.target.value })}
                    placeholder="Enter warranty company name"
                    required
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Description
                  </label>
                  <textarea
                    value={warrantyCompanyForm.description}
                    onChange={(e) => setWarrantyCompanyForm({ ...warrantyCompanyForm, description: e.target.value })}
                    placeholder="Enter warranty company description"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                    rows="3"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={savingWarrantyCompany || !warrantyCompanyForm.name.trim()}
                    className={`flex-1 bg-neon-blue text-bg-main font-medium py-2 rounded-lg transition-all ${savingWarrantyCompany || !warrantyCompanyForm.name.trim() ? 'opacity-60 cursor-not-allowed' : 'hover:bg-opacity-80'}`}
                  >
                    <Plus size={16} className="inline mr-2" />
                    {savingWarrantyCompany ? 'Saving...' : 'Save Warranty Company'}
                  </button>
                  {editingWarrantyCompanyId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForms();
                      }}
                      className="flex-1 bg-cards-gray text-text-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* BILL COMPANY FORM */}
            {activeTab === 'bill' && (
              <form onSubmit={handleAddBillCompany} className="space-y-4">
                <p className="text-sm text-text-secondary">Enter bill company name and description, then click Save.</p>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Bill Company Name *
                  </label>
                  <input
                    type="text"
                    value={billCompanyForm.name}
                    onChange={(e) => setBillCompanyForm({ ...billCompanyForm, name: e.target.value })}
                    placeholder="Enter bill company name"
                    required
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Description
                  </label>
                  <textarea
                    value={billCompanyForm.description}
                    onChange={(e) => setBillCompanyForm({ ...billCompanyForm, description: e.target.value })}
                    placeholder="Enter bill company description"
                    className="w-full bg-bg-main border border-cards-gray rounded-lg px-3 py-2 text-text-main placeholder-text-secondary focus:outline-none focus:border-neon-blue"
                    rows="3"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={savingBillCompany || !billCompanyForm.name.trim()}
                    className={`flex-1 bg-neon-blue text-bg-main font-medium py-2 rounded-lg transition-all ${savingBillCompany || !billCompanyForm.name.trim() ? 'opacity-60 cursor-not-allowed' : 'hover:bg-opacity-80'}`}
                  >
                    <Plus size={16} className="inline mr-2" />
                    {savingBillCompany ? 'Saving...' : 'Save Bill Company'}
                  </button>
                  {editingBillCompanyId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForms();
                      }}
                      className="flex-1 bg-cards-gray text-text-main font-medium py-2 rounded-lg hover:bg-opacity-80 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* List Section */}
        <div className="lg:col-span-2">
          <div className="glassmorphism p-6 rounded-lg">
            {activeTab === 'company' && (
              <div>
                <h2 className="text-xl font-bold text-text-main mb-4">Companies</h2>
                {companies.length === 0 ? (
                  <p className="text-text-secondary text-center py-8">No companies found</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {companies.map((company) => (
                      <div
                        key={company._id}
                        className="flex items-center justify-between p-4 bg-bg-main rounded-lg border border-cards-gray hover:border-neon-blue transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-text-main">{company.companyName}</p>
                          {company.description && (
                            <p className="text-sm text-text-secondary">{company.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditCompany(company)}
                            className="p-2 text-neon-blue hover:bg-cards-gray rounded-lg transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteCompany(company._id)}
                            className="p-2 text-red-500 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'division' && (
              <div>
                <h2 className="text-xl font-bold text-text-main mb-4">Divisions</h2>
                {divisions.length === 0 ? (
                  <p className="text-text-secondary text-center py-8">No divisions found</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {divisions.map((division) => (
                      <div
                        key={division._id}
                        className="flex items-center justify-between p-4 bg-bg-main rounded-lg border border-cards-gray hover:border-neon-blue transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-text-main">{division.divisionName}</p>
                          {division.companyName && (
                            <p className="text-sm text-text-secondary">Company: {division.companyName}</p>
                          )}
                          {division.description && (
                            <p className="text-sm text-text-secondary">{division.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditDivision(division)}
                            className="p-2 text-neon-blue hover:bg-cards-gray rounded-lg transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteDivision(division._id)}
                            className="p-2 text-red-500 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'brand' && (
              <div>
                <h2 className="text-xl font-bold text-text-main mb-4">Brands</h2>
                {brands.length === 0 ? (
                  <p className="text-text-secondary text-center py-8">No brands found</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {brands.map((brand) => (
                      <div
                        key={brand._id}
                        className="flex items-center justify-between p-4 bg-bg-main rounded-lg border border-cards-gray hover:border-neon-blue transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-text-main">{brand.brandName}</p>
                          {brand.description && (
                            <p className="text-sm text-text-secondary">{brand.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditBrand(brand)}
                            className="p-2 text-neon-blue hover:bg-cards-gray rounded-lg transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteBrand(brand._id)}
                            className="p-2 text-red-500 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'warranty' && (
              <div>
                <h2 className="text-xl font-bold text-text-main mb-4">Warranty Companies</h2>
                {warrantyCompanies.length === 0 ? (
                  <p className="text-text-secondary text-center py-8">No warranty companies found</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {warrantyCompanies.map((company) => (
                      <div
                        key={company._id}
                        className="flex items-center justify-between p-4 bg-bg-main rounded-lg border border-cards-gray hover:border-neon-blue transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-text-main">{company.warrantyCompanyName}</p>
                          {company.description && (
                            <p className="text-sm text-text-secondary">{company.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditWarrantyCompany(company)}
                            className="p-2 text-neon-blue hover:bg-cards-gray rounded-lg transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteWarrantyCompany(company._id)}
                            className="p-2 text-red-500 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'bill' && (
              <div>
                <h2 className="text-xl font-bold text-text-main mb-4">Bill Companies</h2>
                {billCompanies.length === 0 ? (
                  <p className="text-text-secondary text-center py-8">No bill companies found</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {billCompanies.map((company) => (
                      <div
                        key={company._id}
                        className="flex items-center justify-between p-4 bg-bg-main rounded-lg border border-cards-gray hover:border-neon-blue transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-text-main">{company.billCompanyName}</p>
                          {company.description && (
                            <p className="text-sm text-text-secondary">{company.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditBillCompany(company)}
                            className="p-2 text-neon-blue hover:bg-cards-gray rounded-lg transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteBillCompany(company._id)}
                            className="p-2 text-red-500 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryManagement;
