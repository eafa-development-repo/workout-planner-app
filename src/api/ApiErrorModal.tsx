import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { subscribeApiErrors } from './error-notifications';
import type { ApiErrorNotice } from './error-notifications';
export function ApiErrorModal() {
  const [notice, setNotice] = useState<ApiErrorNotice | null>(null);
  useEffect(() => subscribeApiErrors(setNotice), []);
  return <Modal transparent animationType="fade" visible={!!notice} onRequestClose={() => setNotice(null)}><View style={s.backdrop}><View style={s.card}><Text style={s.title}>Algo deu errado</Text><Text style={s.message}>{notice?.friendlyMessage}</Text><Text style={s.label}>DETALHES DA API</Text><ScrollView style={s.box}><Text selectable style={s.details}>{notice?.details}</Text></ScrollView><Pressable onPress={() => setNotice(null)} style={s.button}><Text style={s.buttonText}>Entendi</Text></Pressable></View></View></Modal>;
}
const s = StyleSheet.create({ backdrop:{flex:1,backgroundColor:'rgba(12,18,15,.62)',justifyContent:'center',padding:22},card:{backgroundColor:'#fff',borderRadius:18,padding:20,maxHeight:'82%'},title:{color:'#20382E',fontSize:20,fontWeight:'800'},message:{color:'#68766D',fontSize:14,lineHeight:20,marginTop:8},label:{color:'#718277',fontSize:10,fontWeight:'800',letterSpacing:1,marginTop:18,marginBottom:7},box:{maxHeight:230,backgroundColor:'#17211C',borderRadius:10,padding:12},details:{color:'#D7E7DC',fontFamily:'monospace',fontSize:11,lineHeight:16},button:{height:44,borderRadius:10,backgroundColor:'#28735C',alignItems:'center',justifyContent:'center',marginTop:14},buttonText:{color:'#fff',fontSize:14,fontWeight:'700'} });
