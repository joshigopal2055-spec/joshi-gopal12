window.addEventListener('DOMContentLoaded'), async () => {
    const textarea = document.getElementById('note');
    const saveBtn = document.getElementById('save');

    const savedNOte = await window.electronAPI.loadNote();
    textarea.value = savedNOte;

    saveBtn.addEventListener('click', async () => {
        await window.electronAPI.saveNote(textarea.value);
        alert('Note saved!');
    });

}
