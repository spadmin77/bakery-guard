import {useLanguage} from '../../hooks/useLanguage'
export function LoadingScreen({message}:{message?:string}){
 const {t}=useLanguage()
 return <div role="status" className="center-content gap-3 py-16"><span className="material-symbols-outlined animate-spin" aria-hidden>progress_activity</span>{message||t('syncing')}</div>
}
