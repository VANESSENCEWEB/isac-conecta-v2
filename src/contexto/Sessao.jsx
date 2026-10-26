import { useEffect, useMemo, useState } from 'react'
import { buscarPerfil, observarSessao } from '../services/auth.js'
import { supabaseEstaConfigurado } from '../lib/supabase.js'
import { ContextoSessao, guardarPapelTeste, lerPapelTeste } from '../hooks/useSessao.js'

// Espera um instante antes de ler o perfil de novo.
// Recebe quantos milissegundos esperar.
// Devolve uma promessa que resolve quando o tempo passa.
function esperar(milissegundos) {
  return new Promise((resolver) => {
    window.setTimeout(resolver, milissegundos)
  })
}

// Entrega a conta real para as telas. No desenvolvimento, a faixa ainda pode simular um papel.
// Recebe o resto do aplicativo (children).
// Devolve o aplicativo com a sessão disponível.
export function ProvedorSessao({ children }) {
  const [conta, setConta] = useState(null)
  const [papelSimulado, setPapelSimulado] = useState(() => (
    supabaseEstaConfigurado() ? null : lerPapelTeste()
  ))
  const [carregando, setCarregando] = useState(supabaseEstaConfigurado)

  useEffect(() => {
    if (!supabaseEstaConfigurado()) {
      return undefined
    }

    let viva = true

    // A escuta pode disparar na hora. O perfil é buscado no instante seguinte,
    // para não travar o login do Supabase.
    const parar = observarSessao((usuarioId, evento) => {
      window.setTimeout(() => {
        if (!viva) {
          return
        }

        if (!usuarioId) {
          setConta(null)
          setPapelSimulado(lerPapelTeste())
          setCarregando(false)
          return
        }

        if (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION') {
          setPapelSimulado(null)
          guardarPapelTeste(null)
        }

        // O gatilho cria o perfil no cadastro. Se a primeira leitura vier vazia, tenta outra vez.
        buscarPerfil(usuarioId)
          .then(async (perfil) => {
            if (!perfil && viva) {
              await esperar(400)
              return buscarPerfil(usuarioId)
            }

            return perfil
          })
          .then((perfil) => {
            if (!viva) {
              return
            }

            if (!perfil) {
              setConta({ id: usuarioId, nome: '', bairro: '', papel: null })
              setCarregando(false)
              return
            }

            setConta({ id: usuarioId, ...perfil })
            setCarregando(false)
          })
          .catch(() => {
            if (!viva) {
              return
            }

            setConta({ id: usuarioId, nome: '', bairro: '', papel: null })
            setCarregando(false)
          })
      }, 0)
    })

    return () => {
      viva = false
      parar()
    }
  }, [])

  const sessao = useMemo(() => {
    const papel = papelSimulado || conta?.papel || 'visitante'
    const contaReal = Boolean(conta)

    // Troca só a navegação desta aba, no modo de desenvolvimento.
    // Recebe um dos papéis: visitante, morador, comercio ou moderador.
    // Não devolve valor. Não muda o papel gravado no banco.
    function trocarPapel(proximo) {
      if (!import.meta.env.DEV) {
        return
      }

      guardarPapelTeste(proximo)
      setPapelSimulado(proximo)
    }

    // Atualiza o nome ou o bairro na tela, depois que o Perfil salvou no banco.
    // Recebe { nome, bairro }.
    // Não devolve valor.
    function atualizarConta(mudancas) {
      setConta((atual) => (atual ? { ...atual, ...mudancas } : atual))
    }

    return {
      papel,
      papelConta: conta?.papel || null,
      atualizarConta,
      logado: contaReal || papel !== 'visitante',
      contaReal,
      nome: conta?.nome || '',
      bairro: conta?.bairro || '',
      telefone: conta?.telefone || '',
      carregando,
      trocarPapel,
    }
  }, [carregando, conta, papelSimulado])

  return <ContextoSessao.Provider value={sessao}>{children}</ContextoSessao.Provider>
}
