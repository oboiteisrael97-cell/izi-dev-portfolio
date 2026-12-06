const menuButton=document.getElementById('menuToggle');
const navigation=document.getElementById('mainNav');
menuButton.addEventListener('click',()=>{
  const expanded=menuButton.getAttribute('aria-expanded')==='true';
  menuButton.setAttribute('aria-expanded',String(!expanded));
  menuButton.setAttribute('aria-label',expanded?'Open navigation':'Close navigation');
  navigation.classList.toggle('open',!expanded);
});
navigation.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded','false');
  menuButton.setAttribute('aria-label','Open navigation');
}));
document.getElementById('year').textContent=new Date().getFullYear();
