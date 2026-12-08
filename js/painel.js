/* PRII DOCES — Painel com autenticação Supabase e RLS no banco. */
(() => {
  'use strict';
  const cfg = window.PRII_SUPABASE || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.url || '') && /^sb_publishable_[\w-]+$/.test(cfg.publishableKey || '');
  const api = configured && window.supabase ? window.supabase.createClient(cfg.url, cfg.publishableKey, {auth:{detectSessionInUrl:true}}) : null;
  const defaults = (window.PRII_PRODUTOS_INICIAIS || []).map(p => ({...p}));
  const $ = (selector) => document.querySelector(selector);
  const money = (number) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(number);
  const num = (value) => {
    let raw = String(value ?? '').replace(/\s/g,'').replace(/R\$/gi,'');
    if (!raw.trim()) return NaN;
    if (raw.includes(',')) raw = raw.replace(/\./g,'').replace(',','.');
    else if (/^\d+\.\d{3}$/.test(raw)) raw=raw.replace('.','');
    const result = Number(raw);
    return Number.isFinite(result) && result >= 0 && result <= 99999.99 ? Math.round(result*100)/100 : NaN;
  };
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const srcSafe = (value) => {
    const text = String(value || '').trim();
    if (/^assets\/produtos\/[a-zA-Z0-9._-]+$/.test(text)) return text;
    if (/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(text) && text.length < 280000) return text;
    return '';
  };
  const imageHTML = (product, className) => srcSafe(product.image)
    ? `<img class="${className}" src="${srcSafe(product.image)}" alt="" loading="lazy" onerror="this.style.display='none'">`
    : `<div class="${className} product-placeholder" aria-hidden="true">🍰</div>`;
  let state = {products:[], storeOpen:true};
  let saving = false;
  let isAdmin = false;
  async function refresh() {
    const {data,error} = await api.from('painel_catalogo').select('produtos,loja_aberta').eq('id',1).single();
    if (error) throw error;
    state = {products:Array.isArray(data.produtos)?data.produtos:[],storeOpen:data.loja_aberta};
    render();
  }
  let activeFilter = 'Todos';
  let editId = null;
  let quickId = null;
  let deletingId = null;
  let pendingImage = '';
  let currentFocus = null;
  let toastTimer;

  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.classList.remove('visible'),3600);
  }
  async function commit(next, success) {
    if (saving || !isAdmin) { notify('Aguarde ou entre com uma conta autorizada.'); return false; }
    saving=true;
    try {
      const {data,error} = await api.from('painel_catalogo')
        .update({produtos:next.products,loja_aberta:next.storeOpen})
        .eq('id',1).select('id');
      if (error) throw error;
      if (!data?.length) throw Error('Sua conta não tem permissão para salvar.');
      state=next; render(); notify(success || 'Alteração salva no Supabase!');
      return true;
    } catch(error) { notify('Não foi possível salvar: '+(error.message || 'verifique a conexão.'));return false; }
    finally {saving=false;}
  }
  function find(id) { return state.products.find(p=>p.id===id); }
  function renderShop() {
    $('#shop-state-text').textContent = state.storeOpen ? 'Aberta para pedidos' : 'Fechada para pedidos';
    $('#shop-state').classList.toggle('is-closed',!state.storeOpen);
    $('#shop-help').textContent = state.storeOpen ? 'Seus clientes podem fazer pedidos normalmente.' : 'Loja fechada no banco de dados.';
    $('#shop-toggle').textContent = state.storeOpen ? 'Fechar loja' : 'Abrir loja';
    $('#count-all').textContent = state.products.length;
    $('#count-available').textContent = state.products.filter(p=>!p.soldOut && !p.hidden).length;
    $('#count-sold').textContent = state.products.filter(p=>p.soldOut).length;
  }
  function renderProducts() {
    const term = ($('#search-input').value||'').trim().toLocaleLowerCase('pt-BR');
    const items = state.products.filter(p => {
      if (term && !p.name.toLocaleLowerCase('pt-BR').includes(term)) return false;
      if (activeFilter === 'Disponíveis' && (p.soldOut||p.hidden)) return false;
      if (activeFilter === 'Esgotados' && !p.soldOut) return false;
      return true;
    });
    $('#products-list').innerHTML = items.map(p=>`
      <article class="product-card" data-id="${escapeHTML(p.id)}">
        ${imageHTML(p,'product-image')}
        <div class="product-main">
          <h3>${escapeHTML(p.name)}</h3>
          <p class="product-kind">${escapeHTML(p.category||'Outros')}</p>
          <strong class="product-price">${money(p.price)}</strong>
          <div class="product-buttons">
            <button type="button" class="product-edit" data-action="price" data-id="${escapeHTML(p.id)}">Alterar preço</button>
            <button type="button" class="product-more" data-action="edit" data-id="${escapeHTML(p.id)}">Editar</button>
            <button type="button" class="status-action" data-action="soldout" data-id="${escapeHTML(p.id)}">${p.soldOut?'Voltar a vender':'Marcar esgotado'}</button>
          </div>
          ${(p.soldOut||p.hidden)?`<div class="product-badges">${p.soldOut?'<span class="product-badge">Esgotado</span>':''}${p.hidden?'<span class="product-badge hidden-product">Oculto</span>':''}</div>`:''}
        </div>
      </article>`).join('');
    $('#empty-state').hidden = items.length>0;
  }
  function render() { renderShop(); renderProducts(); }
  function showModal(dialog) {
    currentFocus = document.activeElement;
    dialog.showModal();
  }
  function closeModal(dialog) {
    if (dialog.open) dialog.close();
    if(currentFocus?.focus) currentFocus.focus();
  }
  function showError(id, message) { const el=$(id); el.hidden=!message; el.textContent=message||''; }
  function quickEdit(id) {
    const product=find(id); if(!product)return;
    quickId=id;
    $('#quick-product').innerHTML=`${imageHTML(product,'quick-product-image')}<div><strong>${escapeHTML(product.name)}</strong><small>Preço atual: ${money(product.price)}</small></div>`;
    $('#quick-price').value=product.price.toFixed(2).replace('.',',');
    showError('#price-error','');
    showModal($('#price-modal'));
    $('#quick-price').focus(); $('#quick-price').select();
  }
  function newOrEdit(id) {
    editId=id;
    const product=id?find(id):null;
    if(id && !product) return;
    pendingImage=product?.image||'';
    $('#editor-title').textContent=product?'Editar produto':'Adicionar produto';
    $('#field-name').value=product?.name||'';
    $('#field-price').value=product?product.price.toFixed(2).replace('.',','):'';
    const category = product?.category || 'Sobremesas';
    $('#field-category').value=[...$('#field-category').options].some(o=>o.value===category)?category:'Outros';
    $('#field-description').value=product?.description||'';
    $('#field-file').value='';
    $('#image-preview').innerHTML=srcSafe(pendingImage)?`<img alt="Prévia da foto" src="${srcSafe(pendingImage)}">`:'🍰';
    showError('#form-error','');
    const deleteButton = $('#editor-delete');
    if (deleteButton) deleteButton.hidden = !id;
    showModal($('#editor-modal'));
  }
  async function setSoldout(id) {
    const products=state.products.map(p=>p.id===id?{...p,soldOut:!p.soldOut}:p);
    await commit({...state,products},find(id)?.soldOut?'Produto disponível novamente!':'Produto marcado como esgotado!');
  }
  function askDelete(id) {
    const product=find(id); if(!product)return;
    deletingId=id;
    $('#confirm-message').textContent=`Você quer excluir “${product.name}” do cadastro?`;
    showModal($('#confirm-modal'));
  }
  function readImage(file) {
    return new Promise((resolve,reject)=>{
      if(!/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(Error('Escolha uma imagem JPG, PNG ou WebP.'));
      if(file.size>10*1024*1024) return reject(Error('A foto é muito grande. Escolha uma com até 10 MB.'));
      const reader=new FileReader();
      reader.onerror=()=>reject(Error('Não foi possível abrir a foto.'));
      reader.onload=()=>{
        const image=new Image();
        image.onerror=()=>reject(Error('Não foi possível ler a imagem.'));
        image.onload=()=>{
          const max=600, scale=Math.min(1,max/Math.max(image.width,image.height));
          const canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(image.width*scale));
          canvas.height=Math.max(1,Math.round(image.height*scale));
          const ctx=canvas.getContext('2d');
          ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.drawImage(image,0,0,canvas.width,canvas.height);
          const data=canvas.toDataURL('image/jpeg',.67);
          if(data.length>270000) reject(Error('Esta foto ainda é muito grande; escolha uma menor.'));
          else resolve(data);
        };
        image.src=reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  document.addEventListener('click',async(event)=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.hasAttribute('data-close')) {closeModal(button.closest('dialog'));return;}
    if(button.id==='btn-new-top'||button.id==='btn-new-inline'){newOrEdit(null);return;}
    if(button.id==='clear-filters'){activeFilter='Todos';$('#search-input').value='';document.querySelectorAll('.filter').forEach(n=>n.classList.toggle('active',n.dataset.filter===activeFilter));render();return;}
    if(button.classList.contains('filter')){activeFilter=button.dataset.filter;document.querySelectorAll('.filter').forEach(n=>n.classList.toggle('active',n===button));renderProducts();return;}
    if(button.id==='shop-toggle'){await commit({...state,storeOpen:!state.storeOpen},state.storeOpen?'Loja fechada no Supabase.':'Loja aberta no Supabase.');return;}
    const action=button.dataset.action,id=button.dataset.id;
    if(action==='price') quickEdit(id);
    if(action==='edit') newOrEdit(id);
    if(action==='soldout')setSoldout(id);
    if(action==='delete')askDelete(id);
    if(button.id==='export-json') {
      const data=JSON.stringify(state,null,2),blob=new Blob([data],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='prii-doces-produtos-backup.json';document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),500);
      notify('Cópia dos produtos salva!');
    }
  });
  $('#search-input').addEventListener('input',renderProducts);
  $('#price-form').addEventListener('submit',async event=>{
    event.preventDefault(); const price=num($('#quick-price').value);
    if(!Number.isFinite(price)){showError('#price-error','Digite um preço válido, como 12,00.');return;}
    const products=state.products.map(p=>p.id===quickId?{...p,price}:p);
    if(await commit({...state,products},'Preço salvo no Supabase!'))closeModal($('#price-modal'));
  });
  $('#field-file').addEventListener('change',async(event)=>{
    const file=event.target.files?.[0];
    if(!file)return;
    showError('#form-error','');
    try {
      pendingImage=await readImage(file);
      $('#image-preview').innerHTML=`<img alt="Prévia da foto" src="${pendingImage}">`;
    } catch(error){showError('#form-error',error.message||'Foto inválida.');event.target.value='';}
  });
  $('#editor-form').addEventListener('submit',async event=>{
    event.preventDefault();
    const name=$('#field-name').value.trim(),price=num($('#field-price').value);
    if(!name || name.length>70){showError('#form-error','Digite o nome do produto.');$('#field-name').focus();return;}
    if(!Number.isFinite(price)){showError('#form-error','Digite um preço válido, como 12,00.');$('#field-price').focus();return;}
    const product={id:editId || `novo-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name,showName:true,category:$('#field-category').value||'Outros',price,description:$('#field-description').value.trim(),image:srcSafe(pendingImage),soldOut:editId?!!find(editId)?.soldOut:false,hidden:editId?!!find(editId)?.hidden:false};
    const products=editId?state.products.map(p=>p.id===editId?product:p):[product,...state.products];
    if(await commit({...state,products},editId?'Produto atualizado no Supabase!':'Novo produto cadastrado no Supabase!')) closeModal($('#editor-modal'));
  });
  $('#confirm-cancel').addEventListener('click',()=>closeModal($('#confirm-modal')));
  $('#confirm-delete').addEventListener('click',async()=>{
    if(!deletingId)return;
    const products=state.products.filter(p=>p.id!==deletingId);
    if(await commit({...state,products},'Produto excluído do Supabase.'))closeModal($('#confirm-modal'));
    deletingId=null;
  });
  for(const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click',event=>{
    if(event.target===dialog)closeModal(dialog);
  });
  document.querySelectorAll('.mobile-nav a').forEach(a=>a.addEventListener('click',()=>{
    document.querySelectorAll('.mobile-nav a').forEach(n=>n.classList.toggle('current',n===a));
  }));
  // Excluir com segurança fica dentro do formulário de edição, não na lista principal.
  const deleteButton=document.createElement('button');
  deleteButton.type='button';deleteButton.textContent='Excluir este produto';deleteButton.className='delete-in-editor';deleteButton.id='editor-delete';
  deleteButton.style.cssText='border:none;background:transparent;text-decoration:underline;color:#ab596b;font-size:12px;display:block;margin:4px auto 0;';
  deleteButton.addEventListener('click',()=>{
    if(!editId)return;
    const id=editId;
    closeModal($('#editor-modal'));
    askDelete(id);
  });
  $('#form-error').after(deleteButton);
  const errorBox=$('#access-error');
  function accessError(msg) {errorBox.textContent=msg||'';errorBox.hidden=!msg;}
  function accessInfo(msg) {$('#access-info').textContent=msg;}
  async function authorize() {
    if (!api) {accessInfo('Falta configurar a URL e a chave publicável no arquivo js/supabase-config.js.');return;}
    const {data:{user}}=await api.auth.getUser();
    if(!user) {$('#access-screen').hidden=false;$('#inicio').hidden=true;$('.mobile-nav').hidden=true;$('#logout-btn').hidden=true;return;}
    const {data,error}=await api.from('painel_administradores').select('usuario_id').eq('usuario_id',user.id).maybeSingle();
    isAdmin=!!data && !error;
    if (!isAdmin){accessInfo('Esta conta não está autorizada a editar os produtos. Peça ao responsável que libere seu usuário no Supabase.');$('#access-screen').hidden=false;$('#inicio').hidden=true;$('.mobile-nav').hidden=true;return;}
    try{await refresh();$('#access-screen').hidden=true;$('#inicio').hidden=false;$('.mobile-nav').hidden=false;$('#logout-btn').hidden=false;}
    catch(e){accessInfo('Não foi possível carregar os produtos. Confira a configuração do banco.');accessError(e.message);}
  }
  $('#login-form').addEventListener('submit',async e=>{
    e.preventDefault();accessError('');
    if (!api) {accessError('Configure o Supabase antes de entrar.');return;}
    const email=$('#login-email').value.trim(),password=$('#login-password').value;
    const {error}=await api.auth.signInWithPassword({email,password});
    if(error) {accessError('Não foi possível entrar: '+error.message);return;}
    await authorize();
  });
  $('#forgot-password').addEventListener('click',async()=>{
    if(!api){accessError('Configure o Supabase antes de recuperar a senha.');return;}
    const email=$('#login-email').value.trim();
    if(!email){accessError('Digite seu e-mail primeiro.');return;}
    const {error}=await api.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(error){accessError('Não foi possível enviar: '+error.message);return;}
    accessError('');accessInfo('Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.');
  });
  $('#recover-form').addEventListener('submit',async e=>{
    e.preventDefault();accessError('');
    const password=$('#new-password').value;
    const {error}=await api.auth.updateUser({password});
    if(error){accessError('Erro ao definir senha: '+error.message);return;}
    $('#recover-form').hidden=true;$('#login-form').hidden=false;
    accessInfo('Senha atualizada! Você já pode entrar no painel.');
    await api.auth.signOut();
  });
  $('#logout-btn').addEventListener('click',async()=>{await api.auth.signOut();isAdmin=false;$('#access-screen').hidden=false;$('#inicio').hidden=true;$('.mobile-nav').hidden=true;$('#logout-btn').hidden=true;accessInfo('Entre com seu e-mail e senha para cuidar do cardápio.');});
  if(api){api.auth.onAuthStateChange((event)=>{
    if(event==='PASSWORD_RECOVERY') {$('#recover-form').hidden=false;$('#login-form').hidden=true;accessInfo('Crie uma nova senha para sua conta.');$('#access-screen').hidden=false;$('#inicio').hidden=true;$('.mobile-nav').hidden=true;}
  });
  authorize();} else accessInfo('Para ativar o painel, preencha a URL e a chave publicável em js/supabase-config.js.');
})();
