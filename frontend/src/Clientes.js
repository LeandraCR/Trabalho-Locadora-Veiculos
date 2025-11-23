import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { User, Plus, Search, Trash2, Edit, MapPin } from 'lucide-react';

// Configuração da API (Mesma porta do seu backend)
const API_URL = 'http://localhost:5058/api';
const api = axios.create({ baseURL: API_URL });

// --- LISTA DE CLIENTES ---
export const ClientesList = () => {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscaCpf, setBuscaCpf] = useState('');

  const carregarClientes = async () => {
    setLoading(true);
    try {
      const response = await api.get('/clientes');
      setClientes(response.data);
    } catch (error) {
      alert('Erro ao carregar clientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarClientes();
  }, []);

  // Filtro usando a Rota da API criada (Requisito da Rubrica)
  const filtrarPorCpf = async (e) => {
    e.preventDefault();
    if (!buscaCpf) {
      carregarClientes();
      return;
    }
    setLoading(true);
    try {
      // Rota: /api/clientes/por-cpf/{cpf}
      const response = await api.get(`/clientes/por-cpf/${buscaCpf}`);
      // A API retorna um único objeto, então colocamos dentro de um array
      setClientes([response.data]); 
    } catch (error) {
      alert("Nenhum cliente encontrado com este CPF.");
      carregarClientes();
    } finally {
      setLoading(false);
    }
  };

  const deletarCliente = async (id) => {
    if (window.confirm('Tem certeza? Isso apagará também o endereço e histórico deste cliente.')) {
      try {
        await api.delete(`/clientes/${id}`);
        setClientes(clientes.filter(c => c.clienteId !== id));
      } catch (error) {
        alert('Erro ao excluir cliente.');
      }
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><User className="me-2" /> Gestão de Clientes</h2>
        <Link to="/clientes/novo" className="btn btn-success">
          <Plus size={18} className="me-1" /> Novo Cliente
        </Link>
      </div>

      {/* Filtro por CPF */}
      <div className="card mb-4 bg-light">
        <div className="card-body">
          <form onSubmit={filtrarPorCpf} className="d-flex gap-2">
            <input 
              type="text" 
              className="form-control" 
              placeholder="Buscar por CPF (ex: 12345678900)..."
              value={buscaCpf}
              onChange={(e) => setBuscaCpf(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <Search size={18} /> Filtrar
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => {setBuscaCpf(''); carregarClientes();}}>
              Limpar
            </button>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="text-center"><div className="spinner-border text-primary"></div></div>
      ) : (
        <div className="table-responsive shadow-sm rounded">
          <table className="table table-hover bg-white">
            <thead className="table-dark">
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Email</th>
                <th>Cidade/UF</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map(cliente => (
                <tr key={cliente.clienteId}>
                  <td className="fw-bold">{cliente.nome}</td>
                  <td>{cliente.cpf}</td>
                  <td>{cliente.email}</td>
                  <td>
                    {cliente.endereco ? (
                      <span><MapPin size={14}/> {cliente.endereco.cidade}/{cliente.endereco.estado}</span>
                    ) : 'Sem endereço'}
                  </td>
                  <td className="text-end">
                    <Link to={`/clientes/editar/${cliente.clienteId}`} className="btn btn-sm btn-warning me-2"><Edit size={16}/></Link>
                    <button onClick={() => deletarCliente(cliente.clienteId)} className="btn btn-sm btn-danger"><Trash2 size={16}/></button>
                  </td>
                </tr>
              ))}
              {clientes.length === 0 && <tr><td colSpan="5" className="text-center p-3">Nenhum cliente encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- FORMULÁRIO DE CLIENTES (COM ENDEREÇO) ---
export const ClienteForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [cliente, setCliente] = useState({
    nome: '', cpf: '', email: '',
    endereco: {
      logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', cep: ''
    }
  });

  useEffect(() => {
    if (isEditing) {
      api.get(`/clientes/${id}`).then(res => {
        // Se o cliente vier sem endereço, inicializa o objeto vazio para não dar erro
        if(!res.data.endereco) res.data.endereco = { logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', cep: '' };
        setCliente(res.data);
      });
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCliente({ ...cliente, [name]: value });
  };

  // Função especial para atualizar dados dentro do objeto "endereco"
  const handleEnderecoChange = (e) => {
    const { name, value } = e.target;
    setCliente({ 
      ...cliente, 
      endereco: { ...cliente.endereco, [name]: value } 
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await api.put(`/clientes/${id}`, cliente);
      } else {
        await api.post('/clientes', cliente);
      }
      navigate('/clientes');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar. Verifique se o CPF já existe ou se os campos estão corretos.');
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <div className="card shadow">
        <div className="card-header bg-success text-white">
          <h4 className="mb-0">{isEditing ? 'Editar Cliente' : 'Novo Cliente'}</h4>
        </div>
        <div className="card-body p-4">
          <form onSubmit={handleSubmit}>
            <h5 className="text-secondary mb-3">Dados Pessoais</h5>
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Nome Completo</label>
                <input type="text" className="form-control" name="nome" value={cliente.nome} onChange={handleChange} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">CPF</label>
                <input type="text" className="form-control" name="cpf" value={cliente.cpf} onChange={handleChange} required maxLength="11" placeholder="Somente números" />
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" name="email" value={cliente.email} onChange={handleChange} required />
            </div>

            <hr />
            <h5 className="text-secondary mb-3"><MapPin size={18}/> Endereço</h5>
            
            <div className="row mb-3">
              <div className="col-md-2">
                <label className="form-label">CEP</label>
                <input type="text" className="form-control" name="cep" value={cliente.endereco.cep} onChange={handleEnderecoChange} required maxLength="8" />
              </div>
              <div className="col-md-8">
                <label className="form-label">Logradouro (Rua/Av)</label>
                <input type="text" className="form-control" name="logradouro" value={cliente.endereco.logradouro} onChange={handleEnderecoChange} required />
              </div>
              <div className="col-md-2">
                <label className="form-label">Número</label>
                <input type="text" className="form-control" name="numero" value={cliente.endereco.numero} onChange={handleEnderecoChange} required />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-4">
                <label className="form-label">Bairro</label>
                <input type="text" className="form-control" name="bairro" value={cliente.endereco.bairro} onChange={handleEnderecoChange} required />
              </div>
              <div className="col-md-4">
                <label className="form-label">Cidade</label>
                <input type="text" className="form-control" name="cidade" value={cliente.endereco.cidade} onChange={handleEnderecoChange} required />
              </div>
              <div className="col-md-4">
                <label className="form-label">Estado (UF)</label>
                <input type="text" className="form-control" name="estado" value={cliente.endereco.estado} onChange={handleEnderecoChange} required maxLength="2" placeholder="Ex: SP" />
              </div>
            </div>
            
            <div className="mb-4">
               <label className="form-label">Complemento</label>
               <input type="text" className="form-control" name="complemento" value={cliente.endereco.complemento || ''} onChange={handleEnderecoChange} />
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/clientes')}>Cancelar</button>
              <button type="submit" className="btn btn-success">Salvar Cliente</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};