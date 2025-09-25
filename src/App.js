import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const PersonalFinanceTracker = () => {
  const [authToken, setAuthToken] = useState('');
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({});
  const [budgetProgress, setBudgetProgress] = useState([]);

  // Form states
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '' });
  const [transactionForm, setTransactionForm] = useState({
    description: '',
    amount: '',
    categoryId: 1,
    type: 'Expense',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [budgetForm, setBudgetForm] = useState({
    categoryId: 1,
    amount: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    notes: ''
  });
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    targetAmount: '',
    targetDate: new Date(Date.now() + 180*24*60*60*1000).toISOString().split('T')[0]
  });

  const [showRegister, setShowRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const API_BASE = 'http://localhost:5284/api';

  const categories = [
    { id: 1, name: 'Food & Dining', color: '#e74c3c', icon: '🍽️' },
    { id: 2, name: 'Transportation', color: '#3498db', icon: '🚗' },
    { id: 3, name: 'Shopping', color: '#9b59b6', icon: '🛍️' },
    { id: 4, name: 'Entertainment', color: '#f39c12', icon: '🎬' },
    { id: 5, name: 'Bills & Utilities', color: '#34495e', icon: '🏠' },
    { id: 6, name: 'Salary', color: '#27ae60', icon: '💰' },
    { id: 7, name: 'Investment', color: '#16a085', icon: '📈' }
  ];

  // Configure axios defaults
  const api = axios.create({
    baseURL: API_BASE,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Add auth token to requests
  useEffect(() => {
    if (authToken) {
      api.defaults.headers.Authorization = `Bearer ${authToken}`;
    }
  }, [authToken]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const handleError = (error, defaultMessage = 'An error occurred') => {
    const message = error.response?.data?.message || error.message || defaultMessage;
    setError(message);
    console.error('API Error:', error);
  };

  const login = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await api.post('/auth/login', loginForm);
      const { token } = response.data;
      
      setAuthToken(token);
      setUser({ email: loginForm.email });
      setLoginForm({ email: '', password: '' });
      await loadData();
    } catch (error) {
      handleError(error, 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const register = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await api.post('/auth/register', registerForm);
      const { token } = response.data;
      
      setAuthToken(token);
      setUser({ email: registerForm.email, name: registerForm.name });
      setRegisterForm({ name: '', email: '', password: '' });
      setShowRegister(false);
      await loadData();
    } catch (error) {
      handleError(error, 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    if (!authToken) return;
    
    try {
      const [transRes, summaryRes, budgetRes, goalRes, progressRes] = await Promise.all([
        api.get('/transactions').catch(() => ({ data: [] })),
        api.get('/transactions/summary').catch(() => ({ data: {} })),
        api.get('/budgets').catch(() => ({ data: [] })),
        api.get('/financialgoals').catch(() => ({ data: [] })),
        api.get('/budgets/progress').catch(() => ({ data: [] }))
      ]);

      setTransactions(transRes.data || []);
      setSummary(summaryRes.data || {});
      setBudgets(budgetRes.data || []);
      setGoals(goalRes.data || []);
      setBudgetProgress(progressRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const addTransaction = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await api.post('/transactions', {
        ...transactionForm,
        amount: parseFloat(transactionForm.amount),
        categoryId: parseInt(transactionForm.categoryId)
      });
      
      setTransactionForm({
        description: '',
        amount: '',
        categoryId: 1,
        type: 'Expense',
        date: new Date().toISOString().split('T')[0],
        notes: ''
      });
      await loadData();
    } catch (error) {
      handleError(error, 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      await loadData();
    } catch (error) {
      handleError(error, 'Failed to delete transaction');
    }
  };

  const addBudget = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await api.post('/budgets', {
        ...budgetForm,
        amount: parseFloat(budgetForm.amount),
        categoryId: parseInt(budgetForm.categoryId)
      });
      
      setBudgetForm({
        categoryId: 1,
        amount: '',
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        notes: ''
      });
      await loadData();
    } catch (error) {
      handleError(error, 'Failed to create budget');
    } finally {
      setLoading(false);
    }
  };

  const addGoal = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await api.post('/financialgoals', {
        ...goalForm,
        targetAmount: parseFloat(goalForm.targetAmount)
      });
      
      setGoalForm({
        title: '',
        description: '',
        targetAmount: '',
        targetDate: new Date(Date.now() + 180*24*60*60*1000).toISOString().split('T')[0]
      });
      await loadData();
    } catch (error) {
      handleError(error, 'Failed to create goal');
    } finally {
      setLoading(false);
    }
  };

  // Load data on mount and token change
  useEffect(() => {
    if (authToken) {
      loadData();
    }
  }, [authToken]);

  // Login/Register UI
  if (!authToken) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
        <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', width: '400px' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h1 style={{ color: '#007bff', marginBottom: '10px' }}>Personal Finance Tracker</h1>
            <p style={{ color: '#666' }}>Track your expenses and achieve your financial goals</p>
          </div>

          {error && (
            <div style={{ backgroundColor: '#f8d7da', color: '#721c24', padding: '10px', borderRadius: '6px', marginBottom: '20px' }}>
              {error}
            </div>
          )}

          {!showRegister ? (
            <div>
              <h2 style={{ marginBottom: '20px' }}>Sign In</h2>
              <form onSubmit={login} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input
                  type="email"
                  placeholder="Email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                  style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px' }}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px' }}
                  required
                />
                <button 
                  type="submit"
                  disabled={loading}
                  style={{ padding: '12px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px' }}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
              <p style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}>
                Don't have an account? 
                <span 
                  onClick={() => setShowRegister(true)} 
                  style={{ color: '#007bff', cursor: 'pointer', marginLeft: '5px' }}
                >
                  Sign up
                </span>
              </p>
            </div>
          ) : (
            <div>
              <h2 style={{ marginBottom: '20px' }}>Sign Up</h2>
              <form onSubmit={register} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input
                  type="text"
                  placeholder="Full Name"
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm({...registerForm, name: e.target.value})}
                  style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px' }}
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                  style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px' }}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                  style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px' }}
                  required
                />
                <button 
                  type="submit"
                  disabled={loading}
                  style={{ padding: '12px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px' }}
                >
                  {loading ? 'Creating account...' : 'Sign Up'}
                </button>
              </form>
              <p style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}>
                Already have an account? 
                <span 
                  onClick={() => setShowRegister(false)} 
                  style={{ color: '#007bff', cursor: 'pointer', marginLeft: '5px' }}
                >
                  Sign in
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Prepare chart data
  const expenseData = summary.expensesByCategory || [];
  const chartData = expenseData.map(item => ({
    name: item.categoryName || categories.find(c => c.id === item.categoryId)?.name || 'Unknown',
    value: item.amount,
    color: categories.find(c => c.id === item.categoryId)?.color || '#666'
  }));

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa', fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div style={{ backgroundColor: 'white', padding: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto' }}>
          <h1 style={{ color: '#007bff', margin: 0 }}>Personal Finance Tracker</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ color: '#666' }}>Welcome, {user?.name || user?.email}</span>
            <button 
              onClick={() => { setAuthToken(''); setUser(null); }}
              style={{ padding: '8px 16px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        {error && (
          <div style={{ backgroundColor: '#f8d7da', color: '#721c24', padding: '15px', borderRadius: '6px', marginBottom: '20px' }}>
            {error}
            <button onClick={() => setError('')} style={{ float: 'right', background: 'none', border: 'none', color: '#721c24', cursor: 'pointer' }}>×</button>
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '30px' }}>
          {['dashboard', 'transactions', 'budgets', 'goals'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 24px',
                backgroundColor: activeTab === tab ? '#007bff' : 'white',
                color: activeTab === tab ? 'white' : '#007bff',
                border: '2px solid #007bff',
                borderRadius: '8px',
                cursor: 'pointer',
                textTransform: 'capitalize',
                fontWeight: 'bold'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Dashboard */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '30px' }}>
              <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '4px solid #28a745' }}>
                <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>Total Income</p>
                <h2 style={{ margin: '5px 0', color: '#28a745' }}>{formatCurrency(summary.totalIncome || 0)}</h2>
              </div>

              <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '4px solid #dc3545' }}>
                <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>Total Expenses</p>
                <h2 style={{ margin: '5px 0', color: '#dc3545' }}>{formatCurrency(summary.totalExpenses || 0)}</h2>
              </div>

              <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: `4px solid ${(summary.netIncome || 0) >= 0 ? '#28a745' : '#dc3545'}` }}>
                <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>Net Income</p>
                <h2 style={{ margin: '5px 0', color: (summary.netIncome || 0) >= 0 ? '#28a745' : '#dc3545' }}>
                  {formatCurrency(summary.netIncome || 0)}
                </h2>
              </div>
            </div>

            {/* Charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                <h3 style={{ marginTop: 0 }}>Expenses by Category</h3>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>
                    Add some transactions to see spending patterns
                  </div>
                )}
              </div>

              <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                <h3 style={{ marginTop: 0 }}>Budget Progress</h3>
                {budgetProgress.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {budgetProgress.slice(0, 5).map((budget, index) => (
                      <div key={index}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <span style={{ fontWeight: 'bold' }}>{budget.category}</span>
                          <span>{budget.percentage.toFixed(0)}%</span>
                        </div>
                        <div style={{ width: '100%', backgroundColor: '#e9ecef', borderRadius: '4px', height: '8px' }}>
                          <div style={{
                            width: `${Math.min(budget.percentage, 100)}%`,
                            backgroundColor: budget.percentage <= 50 ? '#28a745' : budget.percentage <= 80 ? '#ffc107' : '#dc3545',
                            height: '100%',
                            borderRadius: '4px'
                          }}></div>
                        </div>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                          {formatCurrency(budget.spent)} of {formatCurrency(budget.budgeted)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>
                    Create budgets to track your spending
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Transactions Tab */}
        {activeTab === 'transactions' && (
          <div>
            {/* Add Transaction Form */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
              <h3>Add New Transaction</h3>
              <form onSubmit={addTransaction} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Description</label>
                  <input
                    type="text"
                    value={transactionForm.description}
                    onChange={(e) => setTransactionForm({...transactionForm, description: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={transactionForm.amount}
                    onChange={(e) => setTransactionForm({...transactionForm, amount: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Category</label>
                  <select
                    value={transactionForm.categoryId}
                    onChange={(e) => setTransactionForm({...transactionForm, categoryId: parseInt(e.target.value)})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Type</label>
                  <select
                    value={transactionForm.type}
                    onChange={(e) => setTransactionForm({...transactionForm, type: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  >
                    <option value="Expense">Expense</option>
                    <option value="Income">Income</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Date</label>
                  <input
                    type="date"
                    value={transactionForm.date}
                    onChange={(e) => setTransactionForm({...transactionForm, date: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  style={{ padding: '8px 16px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {loading ? 'Adding...' : 'Add Transaction'}
                </button>
              </form>
            </div>

            {/* Transactions List */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
              <h3>Recent Transactions</h3>
              {transactions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  No transactions yet. Add your first transaction above!
                </div>
              ) : (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {transactions.map(transaction => {
                    const category = categories.find(c => c.id === transaction.categoryId) || categories[0];
                    return (
                      <div key={transaction.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #eee', borderRadius: '8px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                          <div style={{ fontSize: '20px' }}>{category.icon}</div>
                          <div>
                            <div style={{ fontWeight: 'bold' }}>{transaction.description}</div>
                            <div style={{ fontSize: '12px', color: '#666' }}>
                              {category.name} • {new Date(transaction.date).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ 
                            fontWeight: 'bold', 
                            color: transaction.type === 'Income' ? '#28a745' : '#dc3545' 
                          }}>
                            {transaction.type === 'Income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </span>
                          <button
                            onClick={() => deleteTransaction(transaction.id)}
                            style={{ padding: '5px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Budgets Tab */}
        {activeTab === 'budgets' && (
          <div>
            {/* Add Budget Form */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
              <h3>Create New Budget</h3>
              <form onSubmit={addBudget} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Category</label>
                  <select
                    value={budgetForm.categoryId}
                    onChange={(e) => setBudgetForm({...budgetForm, categoryId: parseInt(e.target.value)})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  >
                    {categories.filter(c => !c.name.includes('Salary') && !c.name.includes('Investment')).map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={budgetForm.amount}
                    onChange={(e) => setBudgetForm({...budgetForm, amount: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Month</label>
                  <select
                    value={budgetForm.month}
                    onChange={(e) => setBudgetForm({...budgetForm, month: parseInt(e.target.value)})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  >
                    {Array.from({length: 12}, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {new Date(0, i).toLocaleString('default', { month: 'long' })}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Year</label>
                  <select
                    value={budgetForm.year}
                    onChange={(e) => setBudgetForm({...budgetForm, year: parseInt(e.target.value)})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  >
                    <option value={2024}>2024</option>
                    <option value={2025}>2025</option>
                  </select>
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  style={{ padding: '8px 16px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {loading ? 'Creating...' : 'Create Budget'}
                </button>
              </form>
            </div>

            {/* Budget Progress */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
              <h3>Budget Progress</h3>
              {budgetProgress.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  No budgets created yet. Create your first budget above!
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '15px' }}>
                  {budgetProgress.map((budget, index) => (
                    <div key={index} style={{ padding: '20px', border: '1px solid #eee', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h4 style={{ margin: 0 }}>{budget.category}</h4>
                        <span style={{ 
                          padding: '4px 8px', 
                          borderRadius: '4px', 
                          fontSize: '12px', 
                          backgroundColor: budget.status === 'On Track' ? '#d4edda' : budget.status === 'Warning' ? '#fff3cd' : '#f8d7da',
                          color: budget.status === 'On Track' ? '#155724' : budget.status === 'Warning' ? '#856404' : '#721c24'
                        }}>
                          {budget.status}
                        </span>
                      </div>
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666' }}>
                          <span>Spent: {formatCurrency(budget.spent)}</span>
                          <span>Budget: {formatCurrency(budget.budgeted)}</span>
                        </div>
                        <div style={{ 
                          width: '100%', 
                          backgroundColor: '#e9ecef', 
                          borderRadius: '4px', 
                          height: '8px', 
                          marginTop: '5px' 
                        }}>
                          <div style={{ 
                            width: `${Math.min(budget.percentage, 100)}%`, 
                            backgroundColor: budget.percentage <= 50 ? '#28a745' : budget.percentage <= 80 ? '#ffc107' : '#dc3545',
                            height: '100%', 
                            borderRadius: '4px' 
                          }}></div>
                        </div>
                      </div>
                      <div style={{ fontSize: '14px', color: '#666' }}>
                        {budget.percentage.toFixed(1)}% used • {formatCurrency(budget.remaining)} remaining
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Financial Goals Tab */}
        {activeTab === 'goals' && (
          <div>
            {/* Add Goal Form */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
              <h3>Create Financial Goal</h3>
              <form onSubmit={addGoal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Goal Title</label>
                  <input
                    type="text"
                    value={goalForm.title}
                    onChange={(e) => setGoalForm({...goalForm, title: e.target.value})}
                    placeholder="e.g., Emergency Fund"
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Target Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={goalForm.targetAmount}
                    onChange={(e) => setGoalForm({...goalForm, targetAmount: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Target Date</label>
                  <input
                    type="date"
                    value={goalForm.targetDate}
                    onChange={(e) => setGoalForm({...goalForm, targetDate: e.target.value})}
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Description</label>
                  <input
                    type="text"
                    value={goalForm.description}
                    onChange={(e) => setGoalForm({...goalForm, description: e.target.value})}
                    placeholder="Optional description"
                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  style={{ padding: '8px 16px', backgroundColor: '#17a2b8', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {loading ? 'Creating...' : 'Create Goal'}
                </button>
              </form>
            </div>

            {/* Goals List */}
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
              <h3>My Financial Goals</h3>
              {goals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  No financial goals set yet. Create your first goal above!
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '20px' }}>
                  {goals.map(goal => (
                    <div key={goal.id} style={{ padding: '20px', border: '1px solid #eee', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h4 style={{ margin: 0 }}>{goal.title}</h4>
                        <span style={{ 
                          padding: '4px 8px', 
                          borderRadius: '4px', 
                          fontSize: '12px', 
                          backgroundColor: goal.status === 'Active' ? '#d1ecf1' : '#d4edda',
                          color: goal.status === 'Active' ? '#0c5460' : '#155724'
                        }}>
                          {goal.status}
                        </span>
                      </div>
                      {goal.description && (
                        <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '14px' }}>{goal.description}</p>
                      )}
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666' }}>
                          <span>Current: {formatCurrency(goal.currentAmount || 0)}</span>
                          <span>Target: {formatCurrency(goal.targetAmount)}</span>
                        </div>
                        <div style={{ 
                          width: '100%', 
                          backgroundColor: '#e9ecef', 
                          borderRadius: '4px', 
                          height: '8px', 
                          marginTop: '5px' 
                        }}>
                          <div style={{ 
                            width: `${Math.min((goal.currentAmount || 0) / goal.targetAmount * 100, 100)}%`, 
                            backgroundColor: '#17a2b8',
                            height: '100%', 
                            borderRadius: '4px' 
                          }}></div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666' }}>
                        <span>{((goal.currentAmount || 0) / goal.targetAmount * 100).toFixed(1)}% complete</span>
                        <span>Target: {new Date(goal.targetDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonalFinanceTracker;