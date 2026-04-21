document.addEventListener('DOMContentLoaded', main)

const log = console
const s = 1 // one second
const m = 60 * s

class Pomodoro extends EventTarget {
    currentTask = -1

    tasksPerSession = 0
    taskDurationMins = 0

    breakMins = 0
    longBreakMins = 0

    secsRemaining = 0 // The time remaining for the current task/break

    /** @type {number?} */
    interval = null

    constructor() {
        super()
        this.reset()
    }

    reset() {
        this.secsRemaining = (this.taskDurationMins * m)
    }

    start() {
        this.addEventListener('taskComplete', this.onTaskComplete)
        this.addEventListener('breakComplete', this.onBreakComplete)
        this.addEventListener('longBreakComplete', this.onLongBreakComplete)
        this.startSession()
        this.started = true
        this.dispatchEvent(new CustomEvent('start'))
    }

    stop() {
        this.removeEventListener('taskComplete', this.onTaskComplete)
        this.removeEventListener('breakComplete', this.onBreakComplete)
        this.removeEventListener('longBreakComplete', this.onLongBreakComplete)
        clearInterval(this.interval)
        this.reset()
        this.started = false
        this.currentTask = -1
        this.dispatchEvent(new CustomEvent('stop'))
    }

    onTaskComplete = () => {
        if (this.currentTask == 0) {
            this.startLongBreak()
        }
        else {
            this.startBreak()
        }

        this.currentTask--
    }

    onBreakComplete = () => {
        this.startTask()
    }

    onLongBreakComplete = () => {
        this.dispatchEvent(new CustomEvent('complete'))
        this.stop()
    }

    startSession() {
        this.currentTask = this.tasksPerSession - 1
        this.startTask()
    }

    startTask() {
        this.startInterval(this.taskDurationMins * m, 'task', 'taskComplete')
    }

    startBreak() {
        this.startInterval(this.breakMins * m, 'break', 'breakComplete')
    }

    startLongBreak() {
        this.startInterval(this.longBreakMins * m, 'longBreak', 'longBreakComplete')
    }

    startInterval(secsRemaining, startEvent, completeEvent) {
        this.secsRemaining = secsRemaining
        this.interval = setInterval(() => {
            this.secsRemaining--

            if (this.secsRemaining == 0) {
                clearInterval(this.interval)
                this.dispatchEvent(new CustomEvent(completeEvent))
            }
        }, 1000)

        this.dispatchEvent(new CustomEvent(startEvent))
    }
}

function main() {
    /** @type {HTMLSpanElement} */
    const minsSpan = document.getElementById('mins')
    /** @type {HTMLSpanElement} */
    const secsSpan = document.getElementById('secs')
    /** @type {HTMLButtonElement} */
    const startBtn = document.getElementById('startBtn')
    /** @type {HTMLButtonElement} */
    const stopBtn = document.getElementById('stopBtn')
    /** @type {HTMLButtonElement} */
    const settingsBtn = document.getElementById('settingsBtn')
    /** @type {HTMLFormElement} */
    const form = document.getElementById('settings')

    const pomodoro = new Pomodoro()
    window.pomodoro = pomodoro

    function renderTimer() {
        const remaining = pomodoro.secsRemaining
        const mins = Math.trunc(remaining / m)
        const secs = remaining % m
        
        minsSpan.textContent = mins.toString(10).padStart(2, '0')
        secsSpan.textContent = secs.toString(10).padStart(2, '0')
    }

    /** @type {HTMLInputElement} */
    const tasksPerSessionInput = form.elements['tasksPerSession']
    /** @type {HTMLInputElement} */
    const taskDurationInput = form.elements['taskDuration']
    /** @type {HTMLInputElement} */
    const shortBreakInput = form.elements['shortBreakDuration']
    /** @type {HTMLInputElement} */
    const longBreakInput = form.elements['longBreakDuration']

    function applySettings() {
        pomodoro.tasksPerSession = parseInt(tasksPerSessionInput.value)
        pomodoro.taskDurationMins = parseInt(taskDurationInput.value)
        pomodoro.breakMins = parseInt(shortBreakInput.value)
        pomodoro.longBreakMins = parseInt(longBreakInput.value)
        pomodoro.reset()
    }

    startBtn.addEventListener('click', () => {
        if (form.reportValidity()) {
            applySettings()
            pomodoro.start()
            stopBtn.classList.remove('hidden')
            startBtn.classList.add('hidden')
            
            for (const elem of form.elements) {
                elem.disabled = true
            }
        }
        else {
            // in case settings is hidden show it and report
            // the form errors
            form.classList.remove('hidden')
            form.classList.add('grid')
            form.reportValidity()
        }
    })

    stopBtn.addEventListener('click', () => {
        startBtn.classList.remove('hidden')
        stopBtn.classList.add('hidden')
        pomodoro.stop()

        for (const elem of form.elements) {
            elem.disabled = false
        }
    })

    settingsBtn.addEventListener('click', () => {
        form.classList.toggle('hidden')
        form.classList.toggle('grid')
    })

    form.addEventListener('submit', (evt) => {
        evt.preventDefault()
        applySettings()
        renderTimer()
    })

    /** @type {number?} */
    let frame

    pomodoro.addEventListener('start', () => {
        frame = requestAnimationFrame(function render() {
            renderTimer()
            frame = requestAnimationFrame(render)
        })

    })

    pomodoro.addEventListener('stop', () => {
        cancelAnimationFrame(frame)
        pomodoro.reset()
        renderTimer()
    })
}
