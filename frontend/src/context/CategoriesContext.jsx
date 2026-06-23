import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

// @refresh reset
const CategoriesContext = createContext();

export const CategoriesProvider = ({ children }) => {
  const [companies, setCompanies] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [brands, setBrands] = useState([]);
  const [warrantyCompanies, setWarrantyCompanies] = useState([]);
  const [billCompanies, setBillCompanies] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const [companiesRes, divisionsRes, brandsRes, warrantyRes, billRes] = await Promise.all([
        api.get('/categories/companies'),
        api.get('/categories/divisions'),
        api.get('/categories/brands'),
        api.get('/categories/warranty-companies'),
        api.get('/categories/bill-companies'),
      ]);
      setCompanies(companiesRes.data || []);
      setDivisions(divisionsRes.data || []);
      setBrands(brandsRes.data || []);
      setWarrantyCompanies(warrantyRes.data || []);
      setBillCompanies(billRes.data || []);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCompany = useCallback(async (companyName, description = '') => {
    try {
      const response = await api.post('/categories/companies', {
        companyName,
        description,
      });
      setCompanies((prev) => [...prev, response.data]);
      toast.success('Company added successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add company');
      throw error;
    }
  }, []);

  const updateCompany = useCallback(async (id, companyName, description = '') => {
    try {
      const response = await api.put(`/categories/companies/${id}`, {
        companyName,
        description,
      });
      setCompanies((prev) =>
        prev.map((c) => (c._id === id ? response.data : c))
      );
      toast.success('Company updated successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update company');
      throw error;
    }
  }, []);

  const deleteCompany = useCallback(async (id) => {
    try {
      await api.delete(`/categories/companies/${id}`);
      setCompanies((prev) => prev.filter((c) => c._id !== id));
      toast.success('Company deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete company');
      throw error;
    }
  }, []);

  const addDivision = useCallback(async (divisionName, description = '', companyId) => {
    try {
      const response = await api.post('/categories/divisions', {
        divisionName,
        description,
        companyId,
      });
      setDivisions((prev) => [...prev, response.data]);
      toast.success('Division added successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add division');
      throw error;
    }
  }, []);

  const updateDivision = useCallback(async (id, divisionName, description = '', companyId) => {
    try {
      const response = await api.put(`/categories/divisions/${id}`, {
        divisionName,
        description,
        companyId,
      });
      setDivisions((prev) =>
        prev.map((d) => (d._id === id ? response.data : d))
      );
      toast.success('Division updated successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update division');
      throw error;
    }
  }, []);

  const deleteDivision = useCallback(async (id) => {
    try {
      await api.delete(`/categories/divisions/${id}`);
      setDivisions((prev) => prev.filter((d) => d._id !== id));
      toast.success('Division deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete division');
      throw error;
    }
  }, []);

  const addBrand = useCallback(async (brandName, description = '') => {
    try {
      const response = await api.post('/categories/brands', {
        brandName,
        description,
      });
      setBrands((prev) => [...prev, response.data]);
      toast.success('Brand added successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add brand');
      throw error;
    }
  }, []);

  const updateBrand = useCallback(async (id, brandName, description = '') => {
    try {
      const response = await api.put(`/categories/brands/${id}`, {
        brandName,
        description,
      });
      setBrands((prev) =>
        prev.map((b) => (b._id === id ? response.data : b))
      );
      toast.success('Brand updated successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update brand');
      throw error;
    }
  }, []);

  const deleteBrand = useCallback(async (id) => {
    try {
      await api.delete(`/categories/brands/${id}`);
      setBrands((prev) => prev.filter((b) => b._id !== id));
      toast.success('Brand deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete brand');
      throw error;
    }
  }, []);

  const addWarrantyCompany = useCallback(async (warrantyCompanyName, description = '') => {
    try {
      const response = await api.post('/categories/warranty-companies', {
        warrantyCompanyName,
        description,
      });
      setWarrantyCompanies((prev) => [...prev, response.data]);
      toast.success('Warranty company added successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add warranty company');
      throw error;
    }
  }, []);

  const updateWarrantyCompany = useCallback(async (id, warrantyCompanyName, description = '') => {
    try {
      const response = await api.put(`/categories/warranty-companies/${id}`, {
        warrantyCompanyName,
        description,
      });
      setWarrantyCompanies((prev) =>
        prev.map((c) => (c._id === id ? response.data : c))
      );
      toast.success('Warranty company updated successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update warranty company');
      throw error;
    }
  }, []);

  const deleteWarrantyCompany = useCallback(async (id) => {
    try {
      await api.delete(`/categories/warranty-companies/${id}`);
      setWarrantyCompanies((prev) => prev.filter((c) => c._id !== id));
      toast.success('Warranty company deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete warranty company');
      throw error;
    }
  }, []);

  const addBillCompany = useCallback(async (billCompanyName, description = '') => {
    try {
      const response = await api.post('/categories/bill-companies', {
        billCompanyName,
        description,
      });
      setBillCompanies((prev) => [...prev, response.data]);
      toast.success('Bill company added successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add bill company');
      throw error;
    }
  }, []);

  const updateBillCompany = useCallback(async (id, billCompanyName, description = '') => {
    try {
      const response = await api.put(`/categories/bill-companies/${id}`, {
        billCompanyName,
        description,
      });
      setBillCompanies((prev) =>
        prev.map((c) => (c._id === id ? response.data : c))
      );
      toast.success('Bill company updated successfully');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update bill company');
      throw error;
    }
  }, []);

  const deleteBillCompany = useCallback(async (id) => {
    try {
      await api.delete(`/categories/bill-companies/${id}`);
      setBillCompanies((prev) => prev.filter((c) => c._id !== id));
      toast.success('Bill company deleted successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete bill company');
      throw error;
    }
  }, []);

  const value = {
    companies,
    divisions,
    brands,
    warrantyCompanies,
    billCompanies,
    loading,
    fetchCategories,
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
  };

  return (
    <CategoriesContext.Provider value={value}>
      {children}
    </CategoriesContext.Provider>
  );
};

export const useCategories = () => {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error('useCategories must be used within a CategoriesProvider');
  }
  return context;
};
