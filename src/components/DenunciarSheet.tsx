import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from './Text';
import Button from './Button';
import Campo from './Campo';
import { colors } from '../theme/colors';
import { AlvoDenuncia, MOTIVOS, MotivoId, denunciar, mensagemDeErroDenuncia } from '../lib/reports';

interface DenunciarSheetProps {
  /** `null` = fechada. */
  alvo: AlvoDenuncia | null;
  onClose: () => void;
}

const MAX_DETALHES = 500;

/**
 * Ficha para denunciar uma peça ou uma loja, na mesma linguagem da ficha de filtros:
 * motivo (um só) numa lista de seleção, detalhes opcionais e, no rodapé, enviar. "Outro
 * motivo" exige uma linha de explicação. Depois de enviar, a própria ficha vira o aviso de
 * que a denúncia foi recebida — não há toast nem tela nova.
 */
export default function DenunciarSheet({ alvo, onClose }: DenunciarSheetProps): React.ReactElement {
  const [motivo, setMotivo] = useState<MotivoId | null>(null);
  const [detalhes, setDetalhes] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null); // preenchido = já enviada

  // Cada abertura começa do zero.
  useEffect(() => {
    if (!alvo) return;
    setMotivo(null);
    setDetalhes('');
    setEnviando(false);
    setErro(null);
    setAviso(null);
  }, [alvo]);

  const ehLoja = alvo?.tipo === 'seller';
  const podeEnviar = motivo !== null && (motivo !== 'outro' || detalhes.trim().length >= 5) && !enviando;

  const enviar = async () => {
    if (!alvo || !motivo || !podeEnviar) return;
    setEnviando(true);
    setErro(null);
    try {
      await denunciar({
        target_type: alvo.tipo,
        target_id: alvo.id,
        reason: motivo,
        description: detalhes.trim() || undefined,
      });
      setAviso('Denúncia recebida. Obrigado por avisar — nossa equipe vai analisar.');
    } catch (e) {
      const r = mensagemDeErroDenuncia(e);
      if (r.jaEnviada) setAviso(r.mensagem);
      else setErro(r.mensagem);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal visible={alvo !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        {/* toque fora fecha */}
        <TouchableOpacity activeOpacity={1} onPress={onClose} accessible={false} className="flex-1" />

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView edges={['bottom']} className="bg-background border-t-2 border-ink" style={{ maxHeight: '90%' }}>
            {/* Cabeçalho */}
            <View className="flex-row items-center px-4 min-h-16">
              <View className="flex-1">
                <Text className="text-ink text-2xl font-display-bold">
                  {ehLoja ? 'Denunciar loja' : 'Denunciar peça'}
                </Text>
                <Text className="text-ink-3 text-base font-display-italic" numberOfLines={1}>
                  {alvo?.nome ?? ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                className="w-12 h-12 items-center justify-center"
              >
                <MaterialCommunityIcons name="close" size={26} color={colors.ink.DEFAULT} />
              </TouchableOpacity>
            </View>
            <View className="h-[5px] border-t-2 border-b border-ink" />

            {aviso ? (
              <View className="px-6 py-8 items-center">
                <View className="w-16 h-16 rounded-lg bg-ink items-center justify-center mb-4">
                  <MaterialCommunityIcons name="check-bold" size={32} color={colors.white} />
                </View>
                <Text className="text-ink text-lg font-display-bold text-center">{aviso}</Text>
                <View className="mt-6 self-stretch">
                  <Button variant="primary" label="Fechar" icon="checkmark" onPress={onClose} />
                </View>
              </View>
            ) : (
              <>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 16 }}
                >
                  <Text className="text-ink text-lg font-display-bold px-4 mt-4">Qual é o problema?</Text>
                  <View className="px-4">
                    {MOTIVOS.map((m) => {
                      const ativo = motivo === m.id;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          onPress={() => { setMotivo(m.id); setErro(null); }}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: ativo }}
                          className="flex-row items-center min-h-14 gap-3 border-b border-dotted border-ink-5"
                        >
                          <MaterialCommunityIcons
                            name={ativo ? 'radiobox-marked' : 'radiobox-blank'}
                            size={24}
                            color={ativo ? colors.seal.DEFAULT : colors.ink[5]}
                          />
                          <View className="flex-1 py-2">
                            <Text className={`text-base ${ativo ? 'text-ink font-sans-bold' : 'text-ink-3 font-sans-medium'}`}>
                              {m.rotulo}
                            </Text>
                            <Text className="text-ink-4 text-sm font-display-italic">{m.dica}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View className="px-4 mt-4">
                    <Campo
                      rotulo={motivo === 'outro' ? 'O que aconteceu?' : 'Detalhes (opcional)'}
                      dica="Não escreva senhas, documentos nem dados pessoais."
                      placeholder="Conte o que você viu"
                      value={detalhes}
                      onChangeText={(v) => { setDetalhes(v); setErro(null); }}
                      multilinha
                      maxLength={MAX_DETALHES}
                    />
                    <Text className="text-ink-4 text-sm font-mono mt-1 text-right">
                      {detalhes.length}/{MAX_DETALHES}
                    </Text>
                  </View>

                  {erro ? (
                    <Text className="text-seal text-base font-sans-semibold px-4 mt-3">{erro}</Text>
                  ) : null}
                </ScrollView>

                {/* Rodapé fixo */}
                <View className="flex-row gap-3 px-4 pt-3 pb-3 border-t border-ink">
                  <View className="flex-1">
                    <Button variant="secondary" label="Cancelar" onPress={onClose} disabled={enviando} />
                  </View>
                  <View className="flex-[1.6]">
                    <Button
                      variant="primary"
                      label="Enviar denúncia"
                      icon="flag-outline"
                      onPress={enviar}
                      loading={enviando}
                      disabled={!podeEnviar}
                    />
                  </View>
                </View>
              </>
            )}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
