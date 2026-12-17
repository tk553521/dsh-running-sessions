window.__ModuleLoader__.load({
  id: 'dsh-running-sessions',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ns = 'dsh-running-sessions';
    const dictionaries = {
      zh: {title:'运行会话', close:'关闭', running:'运行中', waiting:'等待交互', empty:'当前没有近期活动会话', loading:'正在加载会话…', hint:'显示运行/等待及近期结束记录，可筛选时间与状态；点击会话打开对话并定位工作区。', search:'筛选标题、目录或 ID', noMatch:'没有匹配的会话', cwd:'目录', updated:'更新', id:'会话 ID', child:'子会话', unknown:'未记录', error:'跳转失败', open:'打开运行会话', count:'个会话', completed:'已结束', errorState:'异常', aborted:'已取消', blocked:'受阻', 'max-tokens':'达到 Token 上限', interrupted:'已中断', forked:'已分叉', stopped:'已停止（原因待确认）', unknownState:'结束原因未知', ended:'结束时间', all:'全部', activeFilter:'运行/等待', endedFilter:'已结束', errorFilter:'异常/受阻', filterLabel:'会话状态', windowLabel:'近期范围', day:'最近 24 小时', days3:'最近 3 天', week:'最近 7 天', revealFailed:'对话已打开，左侧定位尚未完成。请检查工作区筛选条件。'},
      en: {title:'Running sessions', close:'Close', running:'Running', waiting:'Awaiting interaction', empty:'No recent conversations', loading:'Loading sessions…', hint:'Live and recently ended conversations. Filter by period and state; click a row to open and reveal it.', search:'Filter by title, directory or ID', noMatch:'No matching conversations', cwd:'Directory', updated:'Updated', id:'Session ID', child:'Subagent', unknown:'Not recorded', error:'Navigation failed', open:'Open running sessions', count:'sessions', completed:'Completed', errorState:'Error', aborted:'Cancelled', blocked:'Blocked', 'max-tokens':'Token limit reached', interrupted:'Interrupted', forked:'Forked', stopped:'Stopped (reason unconfirmed)', unknownState:'Unknown end reason', ended:'Ended', all:'All', activeFilter:'Running / waiting', endedFilter:'Ended', errorFilter:'Errors / blocked', filterLabel:'Session state', windowLabel:'Recent period', day:'Last 24 hours', days3:'Last 3 days', week:'Last 7 days', revealFailed:'Conversation opened; sidebar reveal did not finish. Check workspace filters.'},
    };
    function keepFirstRowPerId(sortedRows) {
      const seenSessionIds = new Set();
      return sortedRows.filter(row => {
        if (seenSessionIds.has(row.id)) return false;
        seenSessionIds.add(row.id);
        return true;
      });
    }
    function selectActive(list, statuses) {
      return keepFirstRowPerId(Object.values(list.byId).filter(row => {
        const status = statuses.get(row.id);
        return (status?.running ?? row.running) || !!status?.pendingInteraction;
      }).sort((a,b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id)));
    }
    const RECENT_MS = 24 * 60 * 60 * 1000;
    function selectRecent(list, statuses, now, windowMs = RECENT_MS) {
      const rows = keepFirstRowPerId(Object.values(list.byId).flatMap(row => {
        const live = statuses.get(row.id);
        const lifecycle = row.projectionValues?.dshRunningSessionsLifecycle
          || list.projectionsBySession?.[row.id]?.values?.dshRunningSessionsLifecycle;
        const running = live?.running ?? row.running;
        const active = running || !!live?.pendingInteraction;
        const activityAt = lifecycle?.lastAt || row.updatedAt || 0;
        if (!active && (!lifecycle || lifecycle.status === 'none' || activityAt < now - windowMs)) return [];
        const state = live?.pendingInteraction ? 'waiting' : running ? 'running'
          : lifecycle.status === 'running' ? 'stopped' : lifecycle.status;
        return [{...row, activityState:state, activityAt, active:!!active,
          endedAt:active?null:lifecycle?.endedAt, detail:active?'':lifecycle?.detail||''}];
      }).sort((a,b)=>Number(b.active)-Number(a.active) || b.activityAt-a.activityAt || a.id.localeCompare(b.id)));
      const active = rows.filter(row=>row.active);
      return [...active, ...rows.filter(row=>!row.active).slice(0,100)];
    }
    // Workspace membership is authoritative; paths only identify nested ancestors.
    function workspaceKeys(items, sessionId) {
      const owner = items.find(item => item.sessionIds.includes(sessionId));
      if (!owner) return [''];
      const normalize = path => String(path || '').replace(/\\/g, '/').replace(/\/+$/, '').toLocaleLowerCase();
      const target = normalize(owner.path);
      return items.filter(item => item.workspaceId === owner.workspaceId ||
        (normalize(item.path) && target.startsWith(normalize(item.path) + '/')))
        .sort((a,b) => normalize(a.path).length - normalize(b.path).length)
        .map(item => item.workspaceId);
    }
    const css = `
.drs-trigger{display:flex;align-items:center;justify-content:center;gap:6px;min-height:34px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:6px;font:inherit;white-space:nowrap}
.drs-trigger:hover,.drs-row:hover{background:var(--dsw-alias-bg-layer-2)}
.drs-trigger:focus-visible,.drs-close:focus-visible,.drs-row:focus-visible,.drs-search:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.drs-badge{font-size:11px;font-variant-numeric:tabular-nums;border-radius:8px;background:var(--dsw-alias-bg-layer-2);padding:1px 5px;color:var(--dsw-alias-brand-primary)}
.drs-backdrop{position:fixed;inset:0;z-index:1000;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:20px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent)}
.drs-panel{width:620px;max-width:100%;max-height:80vh;display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:13px;overflow:hidden}
.drs-head{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.drs-head h2{font-size:16px;font-weight:600;margin:0;flex:1}
.drs-close{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer;padding:6px 10px;border-radius:6px}
.drs-hint{margin:12px 18px;color:var(--dsw-alias-label-secondary);line-height:1.5}
.drs-search{margin:0 18px 12px;padding:9px 11px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;min-width:0}
.drs-list{overflow:auto;padding:0 10px 12px;min-height:80px}
.drs-row{display:block;width:100%;text-align:left;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:12px;margin:6px 0;background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;cursor:pointer}
.drs-row-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px}
.drs-title{font-weight:600;overflow-wrap:anywhere;line-height:1.45}
.drs-status{white-space:nowrap;font-size:11px;color:var(--dsw-alias-state-success-primary)}
.drs-status.waiting{color:var(--dsw-alias-state-warn-primary)}
.drs-status.failed{color:var(--dsw-alias-state-error-primary)}
.drs-status.ended{color:var(--dsw-alias-label-secondary)}
.drs-filters{display:flex;flex-wrap:wrap;gap:12px;margin:0 18px 12px;color:var(--dsw-alias-label-secondary)}
.drs-filters label{display:flex;align-items:center;gap:6px}
.drs-filters select{border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit}
.drs-filters select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary)}
.drs-meta{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.7;overflow-wrap:anywhere}
.drs-empty{padding:30px 14px;text-align:center;color:var(--dsw-alias-label-secondary)}
.drs-error{margin:0 18px 12px;color:var(--dsw-alias-state-error-primary)}
.drs-reveal-notice{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:1000;pointer-events:auto;max-width:90vw;padding:12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:13px}
@media(max-width:480px){.drs-backdrop{padding:10px}.drs-panel{max-height:90vh}.drs-row-top{flex-direction:column;gap:4px}}
`;
    return {
      inject: ['slots', 'locale', 'uiWorkspace', 'layout'],
      selectActive,
      selectRecent,
      workspaceKeys,
      apply(ctx) {
        const locale = ctx.locale;
        ctx.effect(() => locale.register(ns, dictionaries));
        const t = locale.bind(ns);
        const listeners = new Set();
        let opened = false;
        let sidebarWide = true;
        let revealTarget = null;
        const requestReveal = id => { revealTarget = id; for (const fn of listeners) fn(); };
        const subscribe = fn => {listeners.add(fn); return () => listeners.delete(fn);};
        const setOpen = value => {if (opened === value) return; opened=value; for(const fn of listeners) fn();};
        function useLocale() {
          React.useSyncExternalStore(fn=>locale.subscribe(fn),()=>locale.getSnapshot());
          return t;
        }
        function useActive(props, windowMs = RECENT_MS) {
          const list = props.useSessions(value => value);
          const statuses = props.useSessionStatus(value => value);
          const [clock,setClock] = React.useState(()=>Date.now());
          const rows = React.useMemo(()=>selectRecent(list,statuses,Math.max(clock,Date.now()),windowMs),[list,statuses,clock,windowMs]);
          React.useEffect(()=>{
            const expires = rows.filter(row=>!row.active).map(row=>row.activityAt+windowMs+1);
            if (!expires.length) return;
            const timer = setTimeout(()=>setClock(Date.now()),Math.max(1,Math.min(...expires)-Date.now()));
            return ()=>clearTimeout(timer);
          },[rows,windowMs]);
          return {list,statuses,rows};
        }
        function Glyph() {
          return h('svg',{'aria-hidden':true,width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'},h('path',{d:'M4 4h16v13H9l-5 4V4Z'}),h('path',{d:'M7 11h3l2-4 2 8 2-4h2'}));
        }
        function Trigger(props) {
          React.useEffect(() => { sidebarWide = props.wide; }, [props.wide]);
          const text=useLocale();
          const {rows}=useActive(props);
          const open=React.useSyncExternalStore(subscribe,()=>opened);
          return h('button',{type:'button',className:'drs-trigger',title:`${text('open')} (${rows.length})`,'aria-label':`${text('open')} (${rows.length})`,'aria-expanded':open,'aria-haspopup':'dialog',onClick:()=>setOpen(!open)},h(Glyph),props.wide&&h('span',null,text('title')),h('span',{className:'drs-badge'},rows.length));
        }
        function DialogBody(props) {
          const text=useLocale();
          const [windowMs,setWindowMs]=React.useState(RECENT_MS);
          const [stateFilter,setStateFilter]=React.useState('all');
          const {list,statuses,rows}=useActive(props,windowMs);
          const [query,setQuery]=React.useState('');
          const [error,setError]=React.useState('');
          const panel=React.useRef(null);
          React.useEffect(()=>{
            const prior=document.activeElement;
            const root=panel.current;
            root.querySelector('input')?.focus();
            const focusables=()=>Array.from(root.querySelectorAll('button,input,select,[tabindex="0"]'));
            const onKey=event=>{
              if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);}
              if(event.key==='Tab'){
                const elements=focusables();
                const first=elements[0], last=elements[elements.length-1];
                if(event.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){event.preventDefault();last?.focus();}
                else if(!event.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){event.preventDefault();first?.focus();}
              }
            };
            const onFocus=event=>{if(!root.contains(event.target)) root.querySelector('input')?.focus();};
            document.addEventListener('keydown',onKey,true);
            document.addEventListener('focusin',onFocus);
            return ()=>{
              document.removeEventListener('keydown',onKey,true);
              document.removeEventListener('focusin',onFocus);
              if(prior?.isConnected) prior.focus();
            };
          },[]);
          const needle=query.trim().toLocaleLowerCase();
          const filtered=rows.filter(row=>
            (stateFilter==='all' || stateFilter==='active'&&row.active || stateFilter==='ended'&&!row.active
              || stateFilter==='errors'&&['error','blocked','max-tokens','interrupted','unknown','stopped'].includes(row.activityState))
            && [row.displayTitle,row.title,row.cwd,row.id].some(value=>String(value||'').toLocaleLowerCase().includes(needle)));
          const openRow=row=>{
            try {ctx.uiWorkspace.openSession(row.id);requestReveal(row.id);setOpen(false);}
            catch(cause){setError(`${text('error')}: ${cause instanceof Error?cause.message:String(cause)}`);}
          };
          return h('div',{className:'drs-backdrop',onMouseDown:event=>{if(event.target===event.currentTarget)setOpen(false);}},
            h('section',{ref:panel,className:'drs-panel',role:'dialog','aria-modal':true,'aria-labelledby':'drs-heading','aria-describedby':'drs-hint'},
              h('header',{className:'drs-head'},h(Glyph),h('h2',{id:'drs-heading'},text('title')),h('span',{className:'drs-badge','aria-live':'polite'},`${rows.length} ${text('count')}`),h('button',{type:'button',className:'drs-close',onClick:()=>setOpen(false)},text('close'))),
              h('p',{className:'drs-hint',id:'drs-hint'},text('hint')),
              h('input',{className:'drs-search',type:'search',value:query,placeholder:text('search'),'aria-label':text('search'),onChange:event=>setQuery(event.target.value)}),
              h('div',{className:'drs-filters'},
                h('label',null,text('filterLabel'),h('select',{value:stateFilter,onChange:event=>setStateFilter(event.target.value)},
                  ...[['all','all'],['active','activeFilter'],['ended','endedFilter'],['errors','errorFilter']].map(([value,label])=>h('option',{value,key:value},text(label))))),
                h('label',null,text('windowLabel'),h('select',{value:windowMs,onChange:event=>setWindowMs(Number(event.target.value))},
                  ...[[RECENT_MS,'day'],[3*RECENT_MS,'days3'],[7*RECENT_MS,'week']].map(([value,label])=>h('option',{value,key:value},text(label)))))),
              error&&h('p',{className:'drs-error',role:'alert'},error),
              h('div',{className:'drs-list'},filtered.length?filtered.map(row=>{
                const state=row.activityState;
                const label=state==='error'?'errorState':state==='unknown'?'unknownState':state;
                const tone=state==='waiting'||state==='blocked'||state==='max-tokens'?'waiting':state==='error'?'failed':row.active?'':'ended';
                return h('button',{type:'button',className:'drs-row',key:row.id,onClick:()=>openRow(row)},
                  h('span',{className:'drs-row-top'},h('span',{className:'drs-title'},row.displayTitle||row.title||row.id),h('span',{className:`drs-status ${tone}`},text(label))),
                  row.endedAt&&h('span',{className:'drs-meta'},`${text('ended')}: ${new Date(row.endedAt).toLocaleString(locale.getSnapshot().active)}`),
                  row.detail&&h('span',{className:'drs-meta'},row.detail),
                  h('span',{className:'drs-meta'},`${text('cwd')}: ${row.cwd||text('unknown')}`),
                  h('span',{className:'drs-meta'},`${text('updated')}: ${row.updatedAt?new Date(row.updatedAt).toLocaleString(locale.getSnapshot().active):text('unknown')}`),
                  h('span',{className:'drs-meta'},`${text('id')}: ${row.id}`),
                  row.parentId&&h('span',{className:'drs-meta'},`${text('child')}: ${row.parentId}`));
              }):h('div',{className:'drs-empty',role:'status'},list.phase==='pending'?text('loading'):rows.length?text('noMatch'):text('empty')))));
        }
        function SidebarReveal({sessionId, ...props}) {
          const items = props.useWorkspaces(state => state.items);
          const [failed, setFailed] = React.useState(false);
          const current = props.useSessions(state => Object.values(state.byId)
            .find(row => (row.retainedBy?.mainView ?? 0) > 0)?.id);
          const currentRef = React.useRef(current);
          currentRef.current = current;
          React.useEffect(() => {
            if (!sidebarWide) ctx.layout.toggleSidebar();
            const keys = workspaceKeys(items, sessionId);
            const clicked = new WeakMap();
            let done = false;
            let observer;
            let timeout;
            // Use the existing workspace controls, not CSS classes or private stores.
            const find = key => Array.from(document.querySelectorAll('[data-row-key]'))
              .find(element => element.getAttribute('data-row-key') === key && !element.closest('[inert]'));
            const clickOnce = element => {
              if (!element) return false;
              const signature = `${element.getAttribute('aria-expanded')}:${element.textContent}`;
              if (clicked.get(element) === signature) return false;
              clicked.set(element, signature); element.click(); return true;
            };
            const finish = () => { done = true; observer?.disconnect(); clearTimeout(timeout); };
            const advance = () => {
              if (done) return;
              if (currentRef.current && currentRef.current !== sessionId) {
                finish(); requestReveal(null); return;
              }
              const session = find(`session:${sessionId}`);
              if (session && session.getAttribute('aria-selected') === 'true') {
                session.scrollIntoView({block:'nearest'});
                session.focus({preventScroll:true});
                finish(); requestReveal(null); return;
              }
              // A retained sidebar search can hide the selected row. Dismiss it via
              // its existing clear button, preserving the browser's own state owner.
              const clearLabel = locale.bind('workspace')('search.clear');
              const clear = Array.from(document.querySelectorAll('button[aria-label]'))
                .find(button => button.getAttribute('aria-label') === clearLabel && !button.closest('[inert]'));
              if (clickOnce(clear)) return;
              for (const key of keys) {
                const group = find(`workspace:${key}`);
                if (group?.getAttribute('aria-expanded') === 'false' && clickOnce(group)) return;
              }
              // The workspace browser can collapse older session rows behind More.
              for (const key of keys) {
                const overflow = find(`overflow:${key}`);
                if (overflow && clickOnce(overflow)) return;
              }
            };
            observer = new MutationObserver(advance);
            observer.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true,
              attributeFilter:['aria-selected','aria-expanded','inert']});
            timeout = setTimeout(() => {finish(); setFailed(true);}, 5000);
            advance();
            return finish;
          }, [sessionId, items]);
          const text = useLocale();
          return failed ? h('div', {className:'drs-reveal-notice', role:'status'},
            text('revealFailed'), h('button', {className:'drs-close', type:'button', onClick:()=>requestReveal(null)}, text('close'))) : null;
        }
        function Overlay(props) {
          const open=React.useSyncExternalStore(subscribe,()=>opened);
          const target=React.useSyncExternalStore(subscribe,()=>revealTarget);
          return h(React.Fragment, null, open?h(DialogBody,props):null,
            !open&&target?h(SidebarReveal,{...props,sessionId:target,key:target}):null);
        }
        // Each declaration owns its registration; collapsing the slot unmounts its UI.
        ctx.slots.inject('sidebar.footer.action',()=>ctx.slots.register({name:'sidebar.footer.action',id:ns,order:20},Trigger));
        ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:ns,order:80},Overlay));
        ctx.effect(()=>()=>{setOpen(false);listeners.clear();});
        // Component-owned stylesheet disappears on module/slot teardown.
        function Styles(){return h('style',null,css);}
        ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:`${ns}-styles`,order:79},Styles));
      },
    };
  },
});
