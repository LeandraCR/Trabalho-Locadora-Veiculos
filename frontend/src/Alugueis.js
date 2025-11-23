import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Calendar, Plus, Trash2, Edit, CheckCircle, XCircle } from 'lucide-react';

const API_URL = 'http://localhost:5058/api';
const api = axios.create({ baseURL: API_URL });

// --- LISTA DE ALUGUÉIS ---
export const AlugueisList = () => {
  const [alugueis, setAlugueis] = useState([]);
  const [loading, setLoading] = useState(true);

  const carregarAlugueis = async () => {
    setLoading(true);
    try {
      const response = await api.get('/alugueis');
      setAlugueis(response.data);
    } catch (error) {
      alert('Erro ao carregar aluguéis.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarAlugueis();
  }, []);

  const deletarAluguel = async (id) => {
    if (window.confirm('Deseja cancelar este registro de aluguel?')) {
      try {
        await api.delete(`/alugueis/${id}`);
        setAlugueis(alugueis.filter(a => a.aluguelId !== id));
      } catch (error) {
        alert('Erro ao excluir.');
      }
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><Calendar className="me-2" /> Controle de Aluguéis</h2>
        <Link to="/alugueis/novo" className="btn btn-primary">
          <Plus size={18} className="me-1" /> Novo Aluguel
        </Link>
      </div>

      {loading ? <div className="text-center p-5">Carregando...</div> : (
        <div className="table-responsive shadow-sm rounded">
          <table className="table table-hover bg-white align-middle">
            <thead className="table-dark">
              <tr>
                <th>Cliente</th>
                <th>Veículo</th>
                <th>Início</th>
                <th>Devolução</th>
                <th>Status</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {alugueis.map(aluguel => (
                <tr key={aluguel.aluguelId}>
                  <td className="fw-bold">{aluguel.cliente?.nome || 'Cliente Excluído'}</td>
                  <td>{aluguel.veiculo?.modelo || 'Veículo Excluído'}</td>
                  <td>{new Date(aluguel.dataInicio).toLocaleDateString()}</td>
                  <td>
                    {aluguel.dataDevolucao 
                      ? new Date(aluguel.dataDevolucao).toLocaleDateString() 
                      : <span className="text-muted">--/--/----</span>}
                  </td>
                  <td>
                    {aluguel.dataDevolucao ? (
                      <span className="badge bg-success"><CheckCircle size={12}/> Finalizado</span>
                    ) : (
                      <span className="badge bg-warning text-dark"><Calendar size={12}/> Em Aberto</span>
                    )}
                  </td>
                  <td className="text-end">
                    <Link to={`/alugueis/editar/${aluguel.aluguelId}`} className="btn btn-sm btn-outline-primary me-2" title="Editar/Devolver">
                      <Edit size={16}/>
                    </Link>
                    <button onClick={() => deletarAluguel(aluguel.aluguelId)} className="btn btn-sm btn-outline-danger" title="Excluir">
                      <Trash2 size={16}/>
                    </button>
                  </td>
                </tr>
              ))}
              {alugueis.length === 0 && <tr><td colSpan="6" className="text-center p-4">Nenhum aluguel registrado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- FORMULÁRIO DE ALUGUEL ---
export const AluguelForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  // Estados para os dados do formulário e para as listas de seleção
  const [aluguel, setAluguel] = useState({
    clienteId: '',
    veiculoId: '',
    dataInicio: new Date().toISOString().split('T')[0], // Data de hoje
    dataDevolucao: '',
    valorDiaria: 100,
    quilometragemInicial: 0,
    quilometragemFinal: 0
  });

  const [clientes, setClientes] = useState([]);
  const [veiculos, setVeiculos] = useState([]);

  // Carregar listas para os Dropdowns (Selects)
  useEffect(() => {
    api.get('/clientes').then(res => setClientes(res.data));
    api.get('/veiculos').then(res => setVeiculos(res.data));

    if (isEditing) {
      api.get(`/alugueis/${id}`).then(res => {
        // Ajuste de datas para o input HTML funcionar
        const dados = res.data;
        if(dados.dataInicio) dados.dataInicio = dados.dataInicio.split('T')[0];
        if(dados.dataDevolucao) dados.dataDevolucao = dados.dataDevolucao.split('T')[0];
        setAluguel(dados);
      });
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAluguel({ ...aluguel, [name]: value });
  };

  // Ao selecionar um veículo, puxa a KM atual dele automaticamente
  const handleVeiculoChange = (e) => {
    const veiculoIdSelecionado = e.target.value;
    const veiculoSelecionado = veiculos.find(v => v.veiculoId === parseInt(veiculoIdSelecionado));
    
    setAluguel({
      ...aluguel,
      veiculoId: veiculoIdSelecionado,
      quilometragemInicial: veiculoSelecionado ? veiculoSelecionado.quilometragem : 0
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Prepara o objeto convertendo números
      const payload = {
        ...aluguel,
        aluguelId: id ? parseInt(id) : 0,
        clienteId: parseInt(aluguel.clienteId),
        veiculoId: parseInt(aluguel.veiculoId),
        valorDiaria: parseFloat(aluguel.valorDiaria),
        quilometragemInicial: parseFloat(aluguel.quilometragemInicial),
        // Se a data de devolução estiver vazia, manda null
        dataDevolucao: aluguel.dataDevolucao ? aluguel.dataDevolucao : null,
        quilometragemFinal: aluguel.quilometragemFinal ? parseFloat(aluguel.quilometragemFinal) : null
      };

      if (isEditing) {
        await api.put(`/alugueis/${id}`, payload);
      } else {
        await api.post('/alugueis', payload);
      }
      navigate('/alugueis');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar aluguel. Verifique se preencheu todos os campos obrigatórios.');
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <div className="card shadow">
        <div className="card-header bg-primary text-white">
          <h4 className="mb-0">{isEditing ? 'Gerenciar Aluguel' : 'Novo Contrato de Aluguel'}</h4>
        </div>
        <div className="card-body p-4">
          <form onSubmit={handleSubmit}>
            
            {/* Seleção de Cliente e Veículo */}
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Cliente</label>
                <select className="form-select" name="clienteId" value={aluguel.clienteId} onChange={handleChange} required disabled={isEditing}>
                  <option value="">Selecione o Cliente...</option>
                  {clientes.map(c => <option key={c.clienteId} value={c.clienteId}>{c.nome} (CPF: {c.cpf})</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Veículo</label>
                <select className="form-select" name="veiculoId" value={aluguel.veiculoId} onChange={handleVeiculoChange} required disabled={isEditing}>
                  <option value="">Selecione o Veículo...</option>
                  {veiculos.map(v => <option key={v.veiculoId} value={v.veiculoId}>{v.modelo} ({v.fabricante?.nome})</option>)}
                </select>
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-4">
                <label className="form-label">Data de Início</label>
                <input type="date" className="form-control" name="dataInicio" value={aluguel.dataInicio} onChange={handleChange} required />
              </div>
              <div className="col-md-4">
                <label className="form-label">Valor da Diária (R$)</label>
                <input type="number" className="form-control" name="valorDiaria" value={aluguel.valorDiaria} onChange={handleChange} required />
              </div>
              <div className="col-md-4">
                <label className="form-label">KM Inicial</label>
                <input type="number" className="form-control" name="quilometragemInicial" value={aluguel.quilometragemInicial} onChange={handleChange} required readOnly />
                <small className="text-muted">Puxado automaticamente do veículo</small>
              </div>
            </div>

            {/* Área de Devolução (Aparece sempre, mas útil na edição) */}
            <hr className="my-4"/>
            <h5 className="text-secondary">Dados da Devolução (Preencher ao finalizar)</h5>
            
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Data da Devolução</label>
                <input type="date" className="form-control" name="dataDevolucao" value={aluguel.dataDevolucao || ''} onChange={handleChange} />
              </div>
              <div className="col-md-6">
                <label className="form-label">KM Final (Entrega)</label>
                <input type="number" className="form-control" name="quilometragemFinal" value={aluguel.quilometragemFinal || ''} onChange={handleChange} />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/alugueis')}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Salvar Contrato</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};