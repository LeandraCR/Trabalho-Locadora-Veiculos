import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
// Adicionei o ícone "Calendar" para o menu de aluguéis
import { Car, Plus, Search, Trash2, Edit, Home, User, Calendar } from 'lucide-react';

// --- IMPORTAÇÃO DAS TELAS EXTERNAS ---
import { ClientesList, ClienteForm } from './Clientes';
import { AlugueisList, AluguelForm } from './Alugueis';

// --- CONFIGURAÇÃO DA API ---
const API_URL = 'http://localhost:5058/api';

const api = axios.create({
  baseURL: API_URL,
});

// --- COMPONENTE: LISTA DE VEÍCULOS (Mantido aqui) ---
const VeiculosList = () => {
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [termoBusca, setTermoBusca] = useState('');
  const [erro, setErro] = useState(null);

  const carregarVeiculos = async () => {
    setLoading(true);
    setErro(null);
    try {
      const response = await api.get('/veiculos');
      setVeiculos(response.data);
    } catch (error) {
      console.error("Erro:", error);
      setErro("Não foi possível conectar ao Back-end. Verifique se a API está rodando.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarVeiculos();
  }, []);

  const filtrarPorFabricante = async (e) => {
    e.preventDefault();
    if (!termoBusca) {
      carregarVeiculos();
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(`/veiculos/por-fabricante/${termoBusca}`);
      setVeiculos(response.data);
    } catch (error) {
      setErro("Nenhum veículo encontrado.");
    } finally {
      setLoading(false);
    }
  };

  const deletarVeiculo = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este veículo?')) {
      try {
        await api.delete(`/veiculos/${id}`);
        setVeiculos(veiculos.filter(v => v.veiculoId !== id));
      } catch (error) {
        alert('Erro ao excluir. Verifique se não há aluguéis vinculados a este veículo.');
      }
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><Car className="me-2" /> Catálogo de Veículos</h2>
        <Link to="/veiculos/novo" className="btn btn-success d-flex align-items-center">
          <Plus size={18} className="me-1" /> Novo Veículo
        </Link>
      </div>

      <div className="card mb-4 bg-light">
        <div className="card-body">
          <form onSubmit={filtrarPorFabricante} className="row g-2">
            <div className="col-md-8">
              <input 
                type="text" 
                className="form-control" 
                placeholder="Pesquisar por nome do fabricante..." 
                value={termoBusca} 
                onChange={(e) => setTermoBusca(e.target.value)}
              />
            </div>
            <div className="col-md-4 d-flex gap-2">
              <button type="submit" className="btn btn-primary w-100">
                <Search size={18} className="me-1" /> Filtrar
              </button>
              <button type="button" className="btn btn-outline-secondary w-100" onClick={() => {setTermoBusca(''); carregarVeiculos();}}>
                Limpar
              </button>
            </div>
          </form>
        </div>
      </div>

      {erro && <div className="alert alert-danger">{erro}</div>}

      {loading ? (
        <div className="text-center p-5"><div className="spinner-border text-primary"></div></div>
      ) : (
        <div className="table-responsive shadow-sm rounded">
          <table className="table table-hover mb-0 bg-white">
            <thead className="table-dark">
              <tr>
                <th>Modelo</th>
                <th>Ano</th>
                <th>Fabricante</th>
                <th>KM</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {veiculos.length > 0 ? veiculos.map(veiculo => (
                <tr key={veiculo.veiculoId}>
                  <td className="fw-bold">{veiculo.modelo}</td>
                  <td>{veiculo.anoFabricacao}</td>
                  <td><span className="badge bg-info text-dark">{veiculo.fabricante?.nome || 'N/A'}</span></td>
                  <td>{veiculo.quilometragem.toLocaleString()} km</td>
                  <td className="text-end">
                    <Link to={`/veiculos/editar/${veiculo.veiculoId}`} className="btn btn-sm btn-warning me-2"><Edit size={16} /></Link>
                    <button onClick={() => deletarVeiculo(veiculo.veiculoId)} className="btn btn-sm btn-danger"><Trash2 size={16} /></button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="5" className="text-center py-4 text-muted">Nenhum veículo encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- COMPONENTE: FORMULÁRIO DE VEÍCULOS (Mantido aqui) ---
const VeiculoForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [fabricantes, setFabricantes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [veiculo, setVeiculo] = useState({
    modelo: '',
    anoFabricacao: new Date().getFullYear(),
    quilometragem: 0,
    fabricanteId: ''
  });

  useEffect(() => {
    api.get('/fabricantes').then(res => setFabricantes(res.data)).catch(console.error);
    if (isEditing) {
      api.get(`/veiculos/${id}`).then(res => setVeiculo(res.data)).catch(() => { 
        alert('Erro ao carregar'); 
        navigate('/veiculos'); 
      });
    }
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { 
        ...veiculo, 
        veiculoId: id ? parseInt(id) : 0, 
        anoFabricacao: parseInt(veiculo.anoFabricacao), 
        quilometragem: parseFloat(veiculo.quilometragem), 
        fabricanteId: parseInt(veiculo.fabricanteId) 
      };

      if (isEditing) await api.put(`/veiculos/${id}`, payload);
      else await api.post('/veiculos', payload);
      
      navigate('/veiculos');
    } catch (error) { 
      alert(`Erro: ${error.response?.statusText}`); 
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">{isEditing ? 'Editar Veículo' : 'Cadastrar Novo Veículo'}</h4>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Modelo</label>
                  <input type="text" className="form-control" value={veiculo.modelo} onChange={e => setVeiculo({...veiculo, modelo: e.target.value})} required />
                </div>
                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label">Ano</label>
                    <input type="number" className="form-control" value={veiculo.anoFabricacao} onChange={e => setVeiculo({...veiculo, anoFabricacao: e.target.value})} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">KM</label>
                    <input type="number" className="form-control" value={veiculo.quilometragem} onChange={e => setVeiculo({...veiculo, quilometragem: e.target.value})} required />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label">Fabricante</label>
                  <select className="form-select" value={veiculo.fabricanteId} onChange={e => setVeiculo({...veiculo, fabricanteId: e.target.value})} required>
                    <option value="">Selecione...</option>
                    {fabricantes.map(f => <option key={f.fabricanteId} value={f.fabricanteId}>{f.nome}</option>)}
                  </select>
                </div>
                <div className="d-flex justify-content-between">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/veiculos')}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>Salvar</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- DASHBOARD INICIAL ---
const HomeDashboard = () => (
  <div className="container text-center mt-5">
    <div className="p-5 mb-4 bg-light rounded-3 shadow-sm">
      <h1 className="display-5 fw-bold text-primary">Locadora System</h1>
      <p className="col-md-8 fs-4 mx-auto">Bem-vindo ao sistema de gestão de locação.</p>
      <div className="d-flex justify-content-center gap-3 mt-4">
        <Link to="/veiculos" className="btn btn-primary btn-lg d-flex align-items-center"><Car className="me-2" /> Veículos</Link>
        <Link to="/clientes" className="btn btn-success btn-lg d-flex align-items-center"><User className="me-2" /> Clientes</Link>
        <Link to="/alugueis" className="btn btn-warning btn-lg d-flex align-items-center text-white"><Calendar className="me-2" /> Aluguéis</Link>
      </div>
    </div>
  </div>
);

// --- APP PRINCIPAL ---
function App() {
  return (
    <Router>
      <div className="d-flex flex-column min-vh-100 bg-light">
        {/* MENU SUPERIOR */}
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow">
          <div className="container">
            <Link className="navbar-brand d-flex align-items-center" to="/">
              <Car className="me-2" /> Locadora
            </Link>
            <div className="navbar-collapse">
              <ul className="navbar-nav ms-auto">
                <li className="nav-item">
                  <Link className="nav-link" to="/"><Home size={18} className="me-1"/> Início</Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/veiculos">Veículos</Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/clientes">Clientes</Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link text-warning" to="/alugueis">Aluguéis</Link>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        {/* ÁREA DE CONTEÚDO (ROTAS) */}
        <main className="flex-grow-1 py-3">
          <Routes>
            <Route path="/" element={<HomeDashboard />} />
            
            {/* Rotas de Veículos */}
            <Route path="/veiculos" element={<VeiculosList />} />
            <Route path="/veiculos/novo" element={<VeiculoForm />} />
            <Route path="/veiculos/editar/:id" element={<VeiculoForm />} />
            
            {/* Rotas de Clientes */}
            <Route path="/clientes" element={<ClientesList />} />
            <Route path="/clientes/novo" element={<ClienteForm />} />
            <Route path="/clientes/editar/:id" element={<ClienteForm />} />

            {/* Rotas de Aluguéis */}
            <Route path="/alugueis" element={<AlugueisList />} />
            <Route path="/alugueis/novo" element={<AluguelForm />} />
            <Route path="/alugueis/editar/:id" element={<AluguelForm />} />
            
            <Route path="*" element={<div className="text-center mt-5"><h3>Página não encontrada</h3></div>} />
          </Routes>
        </main>

        <footer className="bg-dark text-white text-center py-3 mt-auto">
          <small>Trabalho Prático - Desenvolvimento Fullstack</small>
        </footer>
      </div>
    </Router>
  );
}

export default App;